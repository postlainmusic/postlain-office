import { verifyBearer } from "./security.mjs";
import { evaluateAction, evaluateEgress, POLICY_VERSION, EGRESS_POLICY_VERSION } from "./policy.mjs";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function response(status, body) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

async function readJson(request) {
  const type = request.headers.get("content-type") || "";
  if (!type.toLowerCase().startsWith("application/json")) throw new Error("content_type_must_be_json");
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > 65536) throw new Error("request_too_large");
  try { assertNoDuplicateJsonKeys(raw); return JSON.parse(raw); } catch (error) { throw new Error(error instanceof Error ? error.message : "invalid_json"); }
}

export function assertNoDuplicateJsonKeys(source) {
  let index = 0;
  const whitespace = () => { while (/\s/.test(source[index] || "")) index++; };
  const parseString = () => {
    const start = index++;
    while (index < source.length) {
      if (source[index] === "\\") { index += 2; continue; }
      if (source[index] === '"') { index++; return JSON.parse(source.slice(start, index)); }
      index++;
    }
    throw new Error("invalid_json_string");
  };
  const parseValue = () => {
    whitespace();
    if (source[index] === "{") {
      index++;
      whitespace();
      const keys = new Set();
      if (source[index] === "}") { index++; return; }
      while (index < source.length) {
        whitespace();
        if (source[index] !== '"') throw new Error("invalid_json_object_key");
        const key = parseString();
        if (keys.has(key)) throw new Error("duplicate_json_key");
        keys.add(key);
        whitespace();
        if (source[index++] !== ":") throw new Error("invalid_json_object_separator");
        parseValue();
        whitespace();
        if (source[index] === "}") { index++; return; }
        if (source[index++] !== ",") throw new Error("invalid_json_object_delimiter");
      }
      throw new Error("unterminated_json_object");
    }
    if (source[index] === "[") {
      index++;
      whitespace();
      if (source[index] === "]") { index++; return; }
      while (index < source.length) {
        parseValue();
        whitespace();
        if (source[index] === "]") { index++; return; }
        if (source[index++] !== ",") throw new Error("invalid_json_array_delimiter");
      }
      throw new Error("unterminated_json_array");
    }
    if (source[index] === '"') { parseString(); return; }
    const start = index;
    while (index < source.length && !/[\s,}\]]/.test(source[index])) index++;
    if (start === index) throw new Error("invalid_json_value");
  };
  parseValue();
  whitespace();
  if (index !== source.length) throw new Error("invalid_json_trailing_content");
}

function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map((key) => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}

async function digest(value) {
  const bytes = new TextEncoder().encode(canonical(value));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return "sha256:" + Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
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
    "SELECT payload_digest, state FROM payload_reviews WHERE payload_digest = ?1 AND state = 'verified' AND reviewer_service_id = 'postlain.minimizer' AND julianday(expires_at) > julianday('now')"
  ).bind(request.payload_digest || "").first();

  const internalGrant = await db.prepare(
    "SELECT 1 AS allowed FROM egress_grants WHERE organization_id = ?1 AND destination_url = ?2 AND purpose = ?3 AND max_classification IN ('internal','confidential') AND state = 'approved' AND julianday(expires_at) > julianday('now')"
  ).bind(request.scope.organization_id, request.destination, request.purpose).first();

  const confidentialGrant = await db.prepare(
    "SELECT 1 AS allowed FROM egress_grants WHERE organization_id = ?1 AND destination_url = ?2 AND purpose = ?3 AND max_classification = 'confidential' AND approver_type = 'human' AND approver_role = 'owner' AND state = 'approved' AND julianday(expires_at) > julianday('now')"
  ).bind(request.scope.organization_id, request.destination, request.purpose).first();

  const artifactRows = artifacts.results || [];
  const projectScopeValid = artifactRows.length === request.artifact_ids.length &&
    artifactRows.every((item) => item.project_id === null || item.project_id === undefined || item.project_id === request.scope.project_id);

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
    if (request.method !== "POST" || !["/v1/policy/evaluate", "/v1/egress/evaluate"].includes(url.pathname)) {
      return response(404, { error: "not_found" });
    }

    let principal;
    try {
      principal = await verifyBearer(request, env);
    } catch (error) {
      const code = error instanceof Error ? error.message : "authentication_required";
      return response(401, { effect: "deny", reason: code });
    }

    let body;
    try {
      const revoked = await env.DB.prepare("SELECT 1 AS revoked FROM revoked_tokens WHERE token_id = ?1").bind(principal.tokenId).first();
      if (revoked) return response(401, { effect: "deny", reason: "token_revoked" });
    } catch {
      return response(503, { effect: "deny", reason: "identity_revocation_store_unavailable" });
    }
    try {
      body = await readJson(request);
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("invalid_request_object");
    } catch (error) {
      const code = error instanceof Error ? error.message : "request_rejected";
      return response(400, { effect: "deny", reason: code });
    }

    try {
      if (url.pathname === "/v1/policy/evaluate") {
        let egress = null;
        if (body.egress) {
          const sameScope = body.egress.scope && body.scope && body.egress.scope.organization_id === body.scope.organization_id && body.egress.scope.project_id === body.scope.project_id && body.egress.scope.task_id === body.scope.task_id;
          const sameCorrelation = body.egress.correlation_id === body.correlation_id;
          const trusted = sameScope && sameCorrelation ? await egressContext(env.DB, body.egress) : {};
          egress = sameScope && sameCorrelation ? evaluateEgress(principal, body.egress, trusted) : { effect: 'deny', reason: 'composed_egress_scope_or_correlation_mismatch', policy_version: EGRESS_POLICY_VERSION };
          if (egress.effect !== "allow") {
            await recordAudit(env.DB, principal, body.correlation_id || "missing-correlation", "composed_egress_policy", "deny", egress.reason, EGRESS_POLICY_VERSION, body.egress.payload_digest || null);
            return response(200, { effect: "deny", reason: "composed_egress_denied", egress, policy_version: POLICY_VERSION, correlation_id: body.correlation_id });
          }
        }

        const requestDigest = await digest(body);
        const approval = body.approval_id
          ? await env.DB.prepare("SELECT state, expires_at, request_digest, approver_type, approver_role FROM approvals WHERE approval_id = ?1 AND organization_id = ?2")
              .bind(body.approval_id, body.scope?.organization_id).first()
          : null;
        const approvalValid = Boolean(approval && approval.state === "approved" &&
          approval.request_digest === requestDigest && Date.parse(approval.expires_at) > Date.now() && ((approval.approver_type === 'human' && approval.approver_role === 'owner') || (approval.approver_type === 'agent' && approval.approver_role === 'director')));

        const lease = body.lease_id && Number.isInteger(body.fencing_token)
          ? await env.DB.prepare("SELECT 1 AS valid FROM write_leases WHERE resource = ?1 AND holder_id = ?2 AND lease_id = ?3 AND fencing_token = ?4 AND julianday(expires_at) > julianday('now')")
              .bind(body.resource, principal.id, body.lease_id, body.fencing_token).first()
          : null;

        const caoHold = await env.DB.prepare(
          "SELECT 1 AS active FROM cao_holds WHERE organization_id = ?1 AND state = 'active' AND (resource IS NULL OR resource = ?2) LIMIT 1"
        ).bind(principal.organizationId, body.resource || "").first();

        const decision = evaluateAction(principal, body, {
          policyCurrent: true,
          approvalValid,
          singleWriterLeaseValid: Boolean(lease),
          activeCaoHold: Boolean(caoHold),
        });
        await recordAudit(env.DB, principal, body.correlation_id || "missing-correlation", "action_policy", decision.effect, decision.reason, POLICY_VERSION, await digest(body));
        return response(200, { ...decision, correlation_id: body.correlation_id, egress });
      }

      const trusted = await egressContext(env.DB, body);
      const decision = evaluateEgress(principal, body, trusted);
      await recordAudit(env.DB, principal, body.correlation_id || "missing-correlation", "egress_policy", decision.effect, decision.reason, EGRESS_POLICY_VERSION, body.payload_digest || null);
      return response(200, { ...decision, correlation_id: body.correlation_id, policy_version: EGRESS_POLICY_VERSION });
    } catch {
      return response(503, { effect: "deny", reason: "policy_or_audit_dependency_unavailable" });
    }
  },
};
