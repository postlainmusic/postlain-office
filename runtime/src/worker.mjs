import { verifyBearer } from "./security.mjs";
import { assertNoDuplicateJsonKeys } from "./json.mjs";
import { sha256Digest } from "./canonical.mjs";
import { evaluateComposed, evaluateEgress, POLICY_VERSION, EGRESS_POLICY_VERSION } from "./policy.mjs";
import { issuePermit, consumeAndExecute } from "./broker.mjs";
import { recordCaoFinding, activateCaoHold, recordVerification, releaseCaoHold } from "./cao.mjs";
import { createLocalTestAdapter } from "./adapter.mjs";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

const ALLOWED_POST_PATHS = new Set([
  "/v1/policy/evaluate",
  "/v1/egress/evaluate",
  "/v1/broker/permits",
  "/v1/broker/execute",
  "/v1/cao/findings",
  "/v1/cao/holds",
  "/v1/cao/holds/release",
  "/v1/verify",
]);

function response(status, body) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

async function readJson(request) {
  const type = request.headers.get("content-type") || "";
  if (!type.toLowerCase().startsWith("application/json")) throw new Error("content_type_must_be_json");
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > 65536) throw new Error("request_too_large");
  try {
    assertNoDuplicateJsonKeys(raw);
    return JSON.parse(raw);
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "invalid_json");
  }
}

async function recordAudit(db, principal, correlationId, eventType, decision, reason, version, payloadDigest = null) {
  await db.prepare(
    "INSERT INTO audit_events (event_id, organization_id, correlation_id, actor_id, event_type, decision, reason_code, policy_version, payload_digest) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)"
  ).bind(crypto.randomUUID(), principal.organizationId, correlationId, principal.id, eventType, decision, reason, version, payloadDigest).run();
}

async function egressContext(db, request) {
  if (!request || !request.scope || typeof request.scope.organization_id !== "string" ||
      !Array.isArray(request.artifact_ids) || request.artifact_ids.length < 1 || request.artifact_ids.length > 100 ||
      typeof request.destination !== "string" || typeof request.purpose !== "string") return {};

  const destination = await db.prepare(
    "SELECT url, destination_type, enabled FROM destinations WHERE url = ?1"
  ).bind(request.destination).first();

  const purpose = await db.prepare(
    "SELECT 1 AS allowed FROM egress_purpose_rules WHERE destination_url = ?1 AND purpose = ?2 AND enabled = 1"
  ).bind(request.destination, request.purpose).first();

  const placeholders = request.artifact_ids.map(() => "?").join(",");
  const artifacts = await db.prepare(
    `SELECT artifact_id, project_id, classification FROM artifacts WHERE organization_id = ?1 AND artifact_id IN (${placeholders})`
  ).bind(request.scope.organization_id, ...request.artifact_ids).all();

  const payloadReview = await db.prepare(
    "SELECT payload_digest, state FROM payload_reviews WHERE organization_id = ?1 AND project_id = ?2 AND payload_digest = ?3 AND state = 'verified' AND reviewer_service_id = 'postlain.minimizer' AND julianday(expires_at) > julianday('now')"
  ).bind(request.scope.organization_id, request.scope.project_id ?? "", request.payload_digest || "").first();

  const internalGrant = await db.prepare(
    "SELECT 1 AS allowed FROM egress_grants WHERE organization_id = ?1 AND destination_url = ?2 AND purpose = ?3 AND max_classification IN ('internal','confidential') AND state = 'approved' AND julianday(expires_at) > julianday('now')"
  ).bind(request.scope.organization_id, request.destination, request.purpose).first();

  const confidentialGrant = await db.prepare(
    "SELECT 1 AS allowed FROM egress_grants WHERE organization_id = ?1 AND destination_url = ?2 AND purpose = ?3 AND max_classification = 'confidential' AND approver_type = 'human' AND approver_role = 'owner' AND state = 'approved' AND julianday(expires_at) > julianday('now')"
  ).bind(request.scope.organization_id, request.destination, request.purpose).first();

  const artifactRows = artifacts.results || [];
  const reqProject = request.scope.project_id ?? "";
  const projectScopeValid = artifactRows.length === request.artifact_ids.length &&
    artifactRows.every((item) => item.project_id === "" || item.project_id === null || item.project_id === undefined || item.project_id === reqProject);

  return {
    destination,
    purposeAllowed: Boolean(purpose),
    artifacts: projectScopeValid ? artifactRows : [],
    payloadReview,
    internalGrantValid: Boolean(internalGrant),
    confidentialGrantValid: Boolean(confidentialGrant),
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return response(200, { status: "ok", component: "postlain-office-runtime", policy_version: POLICY_VERSION });
    }
    if (request.method !== "POST" || !ALLOWED_POST_PATHS.has(url.pathname)) {
      return response(404, { error: "not_found" });
    }

    let principal;
    try {
      principal = await verifyBearer(request, env);
    } catch (error) {
      const code = error instanceof Error ? error.message : "authentication_required";
      return response(401, { effect: "deny", reason: code });
    }

    try {
      const revoked = await env.DB.prepare("SELECT 1 AS revoked FROM revoked_tokens WHERE token_id = ?1").bind(principal.tokenId).first();
      if (revoked) return response(401, { effect: "deny", reason: "token_revoked" });
    } catch {
      return response(503, { effect: "deny", reason: "identity_revocation_store_unavailable" });
    }

    let body;
    try {
      body = await readJson(request);
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("invalid_request_object");
    } catch (error) {
      const code = error instanceof Error ? error.message : "request_rejected";
      return response(400, { effect: "deny", reason: code });
    }

    try {
      if (url.pathname === "/v1/policy/evaluate") {
        const requestDigest = await sha256Digest(body);
        const egressTrusted = body.egress ? await egressContext(env.DB, body.egress) : {};

        const approval = body.approval_id
          ? await env.DB.prepare("SELECT state, expires_at, request_digest, approver_type, approver_role FROM approvals WHERE approval_id = ?1 AND organization_id = ?2")
              .bind(body.approval_id, body.scope?.organization_id ?? "").first()
          : null;
        const approvalValid = Boolean(
          approval && approval.state === "approved" &&
          approval.request_digest === requestDigest &&
          Date.parse(approval.expires_at) > Date.now() &&
          ((approval.approver_type === "human" && approval.approver_role === "owner") ||
           (approval.approver_type === "agent" && approval.approver_role === "director"))
        );

        const spendAuthorization = body.spend_authorization_id
          ? await env.DB.prepare("SELECT * FROM spend_authorizations WHERE authorization_id = ?1 AND organization_id = ?2")
              .bind(body.spend_authorization_id, body.scope?.organization_id ?? "").first()
          : null;

        // Fixed bind order: 6 placeholders matching write_leases columns
        const lease = body.lease_id && Number.isInteger(body.fencing_token)
          ? await env.DB.prepare(
              "SELECT 1 AS valid FROM write_leases WHERE organization_id = ?1 AND project_id = ?2 AND resource = ?3 AND holder_id = ?4 AND lease_id = ?5 AND fencing_token = ?6 AND julianday(expires_at) > julianday('now')"
            ).bind(
              body.scope?.organization_id ?? "",
              body.scope?.project_id ?? "",
              body.resource ?? "",
              principal.id,
              body.lease_id,
              body.fencing_token
            ).first()
          : null;

        const caoHold = await env.DB.prepare(
          "SELECT 1 AS active FROM cao_holds WHERE organization_id = ?1 AND state = 'active' AND (resource IS NULL OR resource = ?2) LIMIT 1"
        ).bind(principal.organizationId, body.resource || "").first();

        const decision = evaluateComposed(principal, body, {
          policyCurrent: true,
          approvalValid,
          singleWriterLeaseValid: Boolean(lease),
          activeCaoHold: Boolean(caoHold),
          egressTrusted,
          spendAuthorization,
        });

        await recordAudit(env.DB, principal, body.correlation_id || "missing-correlation", "action_policy", decision.effect, decision.reason, POLICY_VERSION, requestDigest);
        return response(200, { ...decision, correlation_id: body.correlation_id });
      }

      if (url.pathname === "/v1/egress/evaluate") {
        const trusted = await egressContext(env.DB, body);
        const decision = evaluateEgress(principal, body, trusted);
        await recordAudit(env.DB, principal, body.correlation_id || "missing-correlation", "egress_policy", decision.effect, decision.reason, EGRESS_POLICY_VERSION, body.payload_digest || null);
        return response(200, { ...decision, correlation_id: body.correlation_id, policy_version: EGRESS_POLICY_VERSION });
      }

      if (url.pathname === "/v1/broker/permits") {
        const result = await issuePermit(env.DB, principal, body.request, body.decision, {
          executorId: body.executor_id,
          credentialScope: body.credential_scope,
          ttlSeconds: body.ttl_seconds,
        });
        return response(result.ok ? 201 : 403, result);
      }

      if (url.pathname === "/v1/broker/execute") {
        const adapter = env.ADAPTER || createLocalTestAdapter();
        const result = await consumeAndExecute(env.DB, principal, body.request, {
          permitId: body.permit_id,
          executorId: body.executor_id,
          requiredCredentialScope: body.required_credential_scope,
          adapter,
        });
        return response(result.ok ? 200 : 403, result);
      }

      if (url.pathname === "/v1/cao/findings") {
        const result = await recordCaoFinding(env.DB, principal, body);
        return response(result.ok ? 201 : 403, result);
      }

      if (url.pathname === "/v1/cao/holds") {
        const result = await activateCaoHold(env.DB, principal, body);
        return response(result.ok ? 201 : 403, result);
      }

      if (url.pathname === "/v1/cao/holds/release") {
        const result = await releaseCaoHold(env.DB, principal, body);
        return response(result.ok ? 200 : 403, result);
      }

      if (url.pathname === "/v1/verify") {
        const result = await recordVerification(env.DB, principal, body);
        return response(result.ok ? 201 : 403, result);
      }

      return response(404, { error: "not_found" });
    } catch {
      return response(503, { effect: "deny", reason: "policy_or_audit_dependency_unavailable" });
    }
  },
};
