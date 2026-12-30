import { sha256Digest } from "./canonical.mjs";
import { POLICY_VERSION, scopeMatches } from "./policy.mjs";

const DEFAULT_PERMIT_TTL_SECONDS = 300;
const MAX_CLOCK_SKEW_MS = 30_000;

export function credentialScopeCovers(grantedScopes, requiredScopes) {
  if (!Array.isArray(grantedScopes) || !Array.isArray(requiredScopes)) return false;
  if (requiredScopes.length === 0) return false;
  const granted = new Set(grantedScopes);
  return requiredScopes.every((scope) => typeof scope === "string" && scope.length > 0 && granted.has(scope));
}

function parseJsonArray(raw) {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function issuePermit(db, principal, request, decision, options = {}) {
  if (!principal || !scopeMatches(principal, request?.scope)) {
    return { ok: false, reason: "identity_or_scope_invalid" };
  }
  if (!decision || decision.effect !== "allow") {
    return { ok: false, reason: "decision_not_allow" };
  }
  if (decision.policy_version !== POLICY_VERSION) {
    return { ok: false, reason: "stale_policy_version" };
  }
  if (typeof request.request_id !== "string" || typeof request.correlation_id !== "string" ||
      typeof request.idempotency_key !== "string" || request.idempotency_key.length < 8 ||
      typeof request.action !== "string" || typeof request.resource !== "string" ||
      !request.parameters || typeof request.parameters !== "object" || Array.isArray(request.parameters)) {
    return { ok: false, reason: "malformed_permit_request" };
  }

  const executorId = options.executorId;
  const credentialScope = options.credentialScope;
  if (typeof executorId !== "string" || executorId.length < 1) {
    return { ok: false, reason: "executor_identity_required" };
  }
  if (!Array.isArray(credentialScope) || credentialScope.length === 0 ||
      !credentialScope.every((s) => typeof s === "string" && s.length > 0) ||
      new Set(credentialScope).size !== credentialScope.length) {
    return { ok: false, reason: "credential_scope_invalid" };
  }

  const nowMs = options.nowMs ?? Date.now();
  const ttlSeconds = Number.isInteger(options.ttlSeconds) && options.ttlSeconds > 0
    ? Math.min(options.ttlSeconds, 900)
    : DEFAULT_PERMIT_TTL_SECONDS;
  const issuedAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + ttlSeconds * 1000).toISOString();

  const permitId = "permit." + crypto.randomUUID();
  const nonce = "nonce." + crypto.randomUUID();
  const decisionId = decision.decision_id || ("decision." + crypto.randomUUID());
  const requestDigest = await sha256Digest(request);
  const parametersDigest = await sha256Digest(request.parameters);
  const scopeJson = JSON.stringify({
    organization_id: request.scope.organization_id,
    project_id: request.scope.project_id ?? "",
    ...(request.scope.task_id ? { task_id: request.scope.task_id } : {}),
  });
  const credentialScopeJson = JSON.stringify(credentialScope);

  const insertPermit = db.prepare(
    `INSERT INTO broker_permits (
      permit_id, request_digest, decision_id, principal_id, executor_id,
      scope_json, action, resource, credential_scope_json, nonce,
      idempotency_key, issued_at, expires_at, state
    ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,'issued')`
  ).bind(
    permitId, requestDigest, decisionId, principal.id, executorId,
    scopeJson, request.action, request.resource, credentialScopeJson, nonce,
    request.idempotency_key, issuedAt, expiresAt
  );

  const insertBinding = db.prepare(
    `INSERT INTO broker_permit_bindings (
      permit_id, organization_id, project_id, request_id, correlation_id,
      parameters_digest, policy_version, approval_id
    ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8)`
  ).bind(
    permitId, request.scope.organization_id, request.scope.project_id ?? "",
    request.request_id, request.correlation_id, parametersDigest,
    decision.policy_version, request.approval_id ?? null
  );

  try {
    if (typeof db.batch === "function") {
      await db.batch([insertPermit, insertBinding]);
    } else {
      await insertPermit.run();
      await insertBinding.run();
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/UNIQUE|constraint/i.test(message)) {
      return { ok: false, reason: "duplicate_idempotency_key_or_nonce" };
    }
    throw error;
  }

  return {
    ok: true,
    permit: {
      permit_id: permitId,
      decision_id: decisionId,
      request_id: request.request_id,
      correlation_id: request.correlation_id,
      request_digest: requestDigest,
      parameters_digest: parametersDigest,
      principal_id: principal.id,
      executor_id: executorId,
      scope: JSON.parse(scopeJson),
      action: request.action,
      resource: request.resource,
      credential_scope: credentialScope,
      policy_version: decision.policy_version,
      nonce,
      idempotency_key: request.idempotency_key,
      issued_at: issuedAt,
      expires_at: expiresAt,
      state: "issued",
    },
  };
}

/**
 * IR-01 runtime & IR-04: Revalidate all critical fields, recheck revocations and
 * CAO holds at execution time, atomically consume the permit, reserve idempotency,
 * execute through the scoped adapter, and persist an execution receipt.
 * A consumed permit is NEVER made reusable after timeout or uncertain outcome.
 */
export async function consumeAndExecute(db, principal, request, options = {}) {
  const { permitId, executorId, requiredCredentialScope, adapter, nowMs = Date.now() } = options;
  if (!principal || !scopeMatches(principal, request?.scope)) {
    return { ok: false, reason: "identity_or_scope_invalid" };
  }
  if (typeof permitId !== "string" || typeof executorId !== "string" || !adapter || typeof adapter.execute !== "function") {
    return { ok: false, reason: "malformed_execution_request" };
  }

  // Recheck token revocation at execution time
  const revoked = await db.prepare("SELECT 1 AS revoked FROM revoked_tokens WHERE token_id = ?1")
    .bind(principal.tokenId).first();
  if (revoked) return { ok: false, reason: "token_revoked" };

  // Recheck active CAO hold at execution time
  const caoHold = await db.prepare(
    "SELECT 1 AS active FROM cao_holds WHERE organization_id = ?1 AND state = 'active' AND (resource IS NULL OR resource = ?2) LIMIT 1"
  ).bind(principal.organizationId, request.resource || "").first();
  if (caoHold) return { ok: false, reason: "cao_hold_active" };

  const row = await db.prepare(
    `SELECT p.*, b.organization_id AS b_org, b.project_id AS b_project, b.request_id AS b_request_id,
            b.correlation_id AS b_correlation_id, b.parameters_digest AS b_parameters_digest,
            b.policy_version AS b_policy_version, b.approval_id AS b_approval_id
     FROM broker_permits p
     JOIN broker_permit_bindings b ON b.permit_id = p.permit_id
     WHERE p.permit_id = ?1`
  ).bind(permitId).first();

  if (!row) return { ok: false, reason: "permit_not_found" };
  if (row.state !== "issued") return { ok: false, reason: "permit_not_issued_or_replayed" };

  const issuedMs = Date.parse(row.issued_at);
  const expiresMs = Date.parse(row.expires_at);
  if (!Number.isFinite(issuedMs) || !Number.isFinite(expiresMs)) {
    return { ok: false, reason: "permit_timestamps_invalid" };
  }
  if (issuedMs > nowMs + MAX_CLOCK_SKEW_MS) return { ok: false, reason: "permit_not_yet_valid" };
  if (nowMs >= expiresMs) return { ok: false, reason: "permit_expired" };

  if (row.b_policy_version !== POLICY_VERSION) return { ok: false, reason: "stale_policy_version" };
  if (row.principal_id !== principal.id) return { ok: false, reason: "principal_mismatch" };
  if (row.executor_id !== executorId) return { ok: false, reason: "executor_mismatch" };
  if (row.b_org !== request.scope.organization_id || row.b_project !== (request.scope.project_id ?? "")) {
    return { ok: false, reason: "scope_mismatch" };
  }
  if (row.action !== request.action || row.resource !== request.resource) {
    return { ok: false, reason: "action_or_resource_mismatch" };
  }
  if (row.b_request_id !== request.request_id) return { ok: false, reason: "request_id_mismatch" };
  if (row.idempotency_key !== request.idempotency_key) return { ok: false, reason: "idempotency_key_mismatch" };
  if (row.b_correlation_id !== request.correlation_id) return { ok: false, reason: "correlation_id_mismatch" };

  const requestDigest = await sha256Digest(request);
  const parametersDigest = await sha256Digest(request.parameters);
  if (row.request_digest !== requestDigest) return { ok: false, reason: "request_digest_mismatch" };
  if (row.b_parameters_digest !== parametersDigest) return { ok: false, reason: "parameters_digest_mismatch" };

  const grantedScopes = parseJsonArray(row.credential_scope_json);
  const reqScopes = requiredCredentialScope || grantedScopes || [];
  if (!credentialScopeCovers(grantedScopes, reqScopes)) {
    return { ok: false, reason: "credential_scope_mismatch" };
  }

  // Revalidate approval if bound to the permit
  if (row.b_approval_id) {
    const approval = await db.prepare(
      "SELECT state, expires_at, request_digest FROM approvals WHERE approval_id = ?1 AND organization_id = ?2"
    ).bind(row.b_approval_id, principal.organizationId).first();
    if (!approval || approval.state !== "approved" || approval.request_digest !== requestDigest ||
        Date.parse(approval.expires_at) <= nowMs) {
      return { ok: false, reason: "approval_revoked_or_expired" };
    }
  }

  // Atomic one-time consumption: only the single caller whose UPDATE sees state='issued' wins.
  const nowIso = new Date(nowMs).toISOString();
  const consumeResult = await db.prepare(
    "UPDATE broker_permits SET state = 'consumed' WHERE permit_id = ?1 AND state = 'issued' AND julianday(expires_at) > julianday(?2)"
  ).bind(permitId, nowIso).run();
  const changes = consumeResult?.meta?.changes ?? consumeResult?.changes ?? 0;
  if (changes !== 1) {
    return { ok: false, reason: "permit_not_issued_or_replayed" };
  }

  const executionId = "exec." + crypto.randomUUID();

  // Reserve idempotency record
  try {
    await db.prepare(
      `INSERT INTO idempotency_records (idempotency_key, organization_id, permit_id, execution_id, request_digest, state)
       VALUES (?1,?2,?3,?4,?5,'reserved')`
    ).bind(row.idempotency_key, principal.organizationId, permitId, executionId, requestDigest).run();
  } catch {
    return { ok: false, reason: "duplicate_idempotency_key" };
  }

  await db.prepare(
    "UPDATE broker_permit_bindings SET consumed_at = ?1, execution_id = ?2 WHERE permit_id = ?3"
  ).bind(nowIso, executionId, permitId).run();

  // Execute via scoped adapter only after atomic consumption
  let outcome = "succeeded";
  let reasonCode = "execution_completed";
  let outputDigest = null;
  let output = null;
  try {
    const adapterResult = await adapter.execute({
      executionId,
      permitId,
      principalId: principal.id,
      executorId,
      organizationId: principal.organizationId,
      projectId: request.scope.project_id ?? "",
      action: request.action,
      resource: request.resource,
      parameters: request.parameters,
      credentialScope: grantedScopes,
      idempotencyKey: row.idempotency_key,
      correlationId: request.correlation_id,
    });
    output = adapterResult?.output ?? null;
    outputDigest = output !== null ? await sha256Digest(output) : null;
  } catch (error) {
    outcome = "uncertain";
    reasonCode = error instanceof Error && error.message ? `adapter_error:${error.message}` : "adapter_uncertain_outcome";
  }

  const completedAt = new Date().toISOString();
  await db.prepare(
    `INSERT INTO execution_receipts (
      execution_id, permit_id, organization_id, project_id, correlation_id,
      request_id, idempotency_key, principal_id, executor_id, adapter_id,
      action, resource, request_digest, outcome, reason_code, output_digest,
      started_at, completed_at
    ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18)`
  ).bind(
    executionId, permitId, principal.organizationId, request.scope.project_id ?? "",
    request.correlation_id, request.request_id, row.idempotency_key,
    principal.id, executorId, adapter.id || "local-test-adapter",
    request.action, request.resource, requestDigest, outcome, reasonCode,
    outputDigest, nowIso, completedAt
  ).run();

  await db.prepare(
    "UPDATE idempotency_records SET state = ?1, updated_at = ?2 WHERE idempotency_key = ?3"
  ).bind(outcome, completedAt, row.idempotency_key).run();

  await db.prepare(
    `INSERT INTO audit_events (event_id, organization_id, correlation_id, actor_id, event_type, decision, reason_code, policy_version, payload_digest)
     VALUES (?1,?2,?3,?4,'broker_execution',?5,?6,?7,?8)`
  ).bind(
    crypto.randomUUID(), principal.organizationId, request.correlation_id,
    principal.id, outcome === "succeeded" ? "allow" : "deny", reasonCode,
    POLICY_VERSION, requestDigest
  ).run();

  return {
    ok: outcome === "succeeded",
    reason: reasonCode,
    receipt: {
      execution_id: executionId,
      permit_id: permitId,
      outcome,
      reason_code: reasonCode,
      output_digest: outputDigest,
      adapter_id: adapter.id || "local-test-adapter",
      started_at: nowIso,
      completed_at: completedAt,
    },
    ...(output !== null ? { output } : {}),
  };
}
