import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { createTestD1 } from "./d1_harness.mjs";
import { encodeBase64Url } from "../src/security.mjs";
import { evaluateComposed, evaluateSpendAuthorization, POLICY_VERSION } from "../src/policy.mjs";
import { issuePermit, consumeAndExecute } from "../src/broker.mjs";
import { recordCaoFinding, activateCaoHold, recordVerification, releaseCaoHold } from "../src/cao.mjs";
import { createLocalTestAdapter } from "../src/adapter.mjs";
import worker from "../src/worker.mjs";

globalThis.crypto ??= webcrypto;

const encoder = new TextEncoder();
const SECRET = "phase1-test-secret-with-at-least-32-bytes";
const DIGEST_A = "sha256:" + "a".repeat(64);
const DIGEST_B = "sha256:" + "b".repeat(64);

async function makeBearer(claims) {
  const payload = encodeBase64Url(encoder.encode(JSON.stringify(claims)));
  const key = await crypto.subtle.importKey("raw", encoder.encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return `Bearer ${payload}.${encodeBase64Url(new Uint8Array(sig))}`;
}

const builderPrincipal = Object.freeze({
  id: "agent.builder",
  type: "agent",
  role: "builder",
  organizationId: "postlain",
  projects: ["office"],
  permissions: ["resource:read", "resource:write:repo:office"],
  delegatedActions: ["repo.contents.update"],
  tokenId: "jti.builder.1",
});

const caoPrincipal = Object.freeze({
  id: "agent.cao",
  type: "agent",
  role: "cao",
  organizationId: "postlain",
  projects: ["*"],
  permissions: ["cao:read", "cao:hold"],
  delegatedActions: [],
  tokenId: "jti.cao.1",
});

function baseMutationRequest(overrides = {}) {
  return {
    request_id: "req.1",
    correlation_id: "corr.1",
    action_family: "mutate_existing_resource",
    action: "repo.contents.update",
    resource: "repo:office",
    parameters: { path: "README.md" },
    idempotency_key: "idem-key-0001",
    recovery_plan: "revert commit on main",
    scope: { organization_id: "postlain", project_id: "office" },
    ...overrides,
  };
}

// --- IR-02: Spend authorization tests ---
test("IR-02: spend authorization validates server-side Owner record and rejects invalid states", () => {
  const now = Date.parse("2026-12-30T12:00:00Z");
  const spendReq = {
    request_id: "req.spend.1",
    correlation_id: "corr.spend.1",
    action_family: "new_spend_or_billable_usage",
    action: "provider.api.call",
    resource: "provider:openai",
    parameters: { provider: "openai", product: "api", purpose: "analysis", amount: 500, currency: "USD" },
    idempotency_key: "idem-spend-001",
    scope: { organization_id: "postlain", project_id: "office" },
  };
  const validAuth = {
    organization_id: "postlain",
    project_id: "office",
    provider: "openai",
    product: "api",
    purpose: "analysis",
    scope_resource: "provider:openai",
    currency: "USD",
    ceiling_amount: 1000,
    spent_amount: 200,
    approver_type: "human",
    approver_role: "owner",
    state: "approved",
    valid_from: "2026-12-30T00:00:00Z",
    expires_at: "2026-12-31T00:00:00Z",
  };

  assert.equal(evaluateSpendAuthorization(builderPrincipal, spendReq, validAuth, now).effect, "allow");
  assert.equal(evaluateSpendAuthorization(builderPrincipal, spendReq, null, now).reason, "owner_spend_authorization_missing");
  assert.equal(evaluateSpendAuthorization(builderPrincipal, spendReq, { ...validAuth, state: "revoked" }, now).effect, "deny");
  assert.equal(evaluateSpendAuthorization(builderPrincipal, spendReq, { ...validAuth, approver_role: "director" }, now).reason, "spend_approver_must_be_owner");
  assert.equal(evaluateSpendAuthorization(builderPrincipal, spendReq, { ...validAuth, currency: "EUR" }, now).reason, "spend_currency_mismatch");
  assert.equal(evaluateSpendAuthorization(builderPrincipal, spendReq, { ...validAuth, spent_amount: 600 }, now).reason, "spend_ceiling_exceeded");
  assert.equal(evaluateSpendAuthorization(builderPrincipal, spendReq, { ...validAuth, expires_at: "2026-12-30T11:59:59Z" }, now).reason, "spend_authorization_expired");
  assert.equal(evaluateSpendAuthorization(builderPrincipal, spendReq, { ...validAuth, valid_from: "2026-12-30T13:00:00Z" }, now).reason, "spend_authorization_not_yet_valid");
});

// --- IR-03: Composed PDP + egress tests ---
test("IR-03: composed PDP blocks action when egress denies, and blocks egress when action denies", () => {
  const egress = {
    destination: "https://provider.example/v1",
    purpose: "public-docs",
    correlation_id: "corr.1",
    artifact_ids: ["a1"],
    payload_digest: DIGEST_A,
    scope: { organization_id: "postlain", project_id: "office" },
  };
  const req = baseMutationRequest({ egress });

  // Egress missing minimization => composed deny even though action would allow
  const denied = evaluateComposed(builderPrincipal, req, {
    policyCurrent: true,
    singleWriterLeaseValid: true,
    egressTrusted: {
      destination: { url: egress.destination, enabled: 1 },
      purposeAllowed: true,
      artifacts: [{ artifact_id: "a1", classification: "public" }],
      payloadReview: null,
    },
  });
  assert.equal(denied.effect, "deny");
  assert.equal(denied.reason, "composed_egress_denied");

  // Egress allow + missing lease => action deny
  const actionDenied = evaluateComposed(builderPrincipal, req, {
    policyCurrent: true,
    singleWriterLeaseValid: false,
    egressTrusted: {
      destination: { url: egress.destination, enabled: 1 },
      purposeAllowed: true,
      artifacts: [{ artifact_id: "a1", classification: "public" }],
      payloadReview: { state: "verified", payload_digest: DIGEST_A },
    },
  });
  assert.equal(actionDenied.effect, "deny");
  assert.equal(actionDenied.reason, "single_writer_lease_missing");

  // Correlation mismatch => composed deny
  const corrMismatch = evaluateComposed(builderPrincipal, { ...req, egress: { ...egress, correlation_id: "other" } }, {
    policyCurrent: true,
    singleWriterLeaseValid: true,
  });
  assert.equal(corrMismatch.effect, "deny");
  assert.equal(corrMismatch.egress.reason, "composed_egress_scope_or_correlation_mismatch");

  // Both allow => composed allow
  const allowed = evaluateComposed(builderPrincipal, req, {
    policyCurrent: true,
    singleWriterLeaseValid: true,
    egressTrusted: {
      destination: { url: egress.destination, enabled: 1 },
      purposeAllowed: true,
      artifacts: [{ artifact_id: "a1", classification: "public" }],
      payloadReview: { state: "verified", payload_digest: DIGEST_A },
    },
  });
  assert.equal(allowed.effect, "allow");
  assert.equal(allowed.egress.effect, "allow");
});

// --- IR-01 runtime & IR-04: Atomic Broker Permit Lifecycle ---
test("IR-01 & IR-04: permit issuance, atomic consumption, replay, concurrent double-consume, and binding checks", async () => {
  const db = createTestD1();
  const req = baseMutationRequest();
  const decision = { effect: "allow", reason: "delegated_mutation_permitted", policy_version: POLICY_VERSION };

  const issued = await issuePermit(db, builderPrincipal, req, decision, {
    executorId: "service.broker",
    credentialScope: ["repo:write:office"],
  });
  assert.equal(issued.ok, true);
  const permitId = issued.permit.permit_id;

  // Duplicate idempotency key rejected at issuance
  const dup = await issuePermit(db, builderPrincipal, req, decision, {
    executorId: "service.broker",
    credentialScope: ["repo:write:office"],
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, "duplicate_idempotency_key_or_nonce");

  // Mismatched executor, correlation_id, request digest, credential scope rejected
  const adapter = createLocalTestAdapter();
  assert.equal((await consumeAndExecute(db, builderPrincipal, req, { permitId, executorId: "other.exec", adapter })).reason, "executor_mismatch");
  assert.equal((await consumeAndExecute(db, builderPrincipal, { ...req, correlation_id: "wrong" }, { permitId, executorId: "service.broker", adapter })).reason, "correlation_id_mismatch");
  assert.equal((await consumeAndExecute(db, builderPrincipal, { ...req, parameters: { path: "tampered" } }, { permitId, executorId: "service.broker", adapter })).reason, "request_digest_mismatch");
  assert.equal((await consumeAndExecute(db, builderPrincipal, req, { permitId, executorId: "service.broker", requiredCredentialScope: ["admin:all"], adapter })).reason, "credential_scope_mismatch");

  // Concurrent consumption: exactly one wins
  const [r1, r2] = await Promise.all([
    consumeAndExecute(db, builderPrincipal, req, { permitId, executorId: "service.broker", requiredCredentialScope: ["repo:write:office"], adapter }),
    consumeAndExecute(db, builderPrincipal, req, { permitId, executorId: "service.broker", requiredCredentialScope: ["repo:write:office"], adapter }),
  ]);
  const winners = [r1, r2].filter((r) => r.ok);
  const losers = [r1, r2].filter((r) => !r.ok);
  assert.equal(winners.length, 1);
  assert.equal(losers.length, 1);
  assert.equal(losers[0].reason, "permit_not_issued_or_replayed");

  // Replay after success rejected
  const replay = await consumeAndExecute(db, builderPrincipal, req, { permitId, executorId: "service.broker", adapter });
  assert.equal(replay.ok, false);
  assert.equal(replay.reason, "permit_not_issued_or_replayed");
});

test("IR-04: adapter error records uncertain outcome and permit is NOT reusable", async () => {
  const db = createTestD1();
  const req = baseMutationRequest({ request_id: "req.err", idempotency_key: "idem-err-0001" });
  const decision = { effect: "allow", reason: "delegated_mutation_permitted", policy_version: POLICY_VERSION };
  const issued = await issuePermit(db, builderPrincipal, req, decision, {
    executorId: "service.broker",
    credentialScope: ["repo:write:office"],
  });
  const failingAdapter = createLocalTestAdapter({
    id: "failing-adapter",
    handler: async () => { throw new Error("network_timeout"); },
  });
  const res = await consumeAndExecute(db, builderPrincipal, req, {
    permitId: issued.permit.permit_id,
    executorId: "service.broker",
    adapter: failingAdapter,
  });
  assert.equal(res.ok, false);
  assert.equal(res.receipt.outcome, "uncertain");

  // Retry with same permit is blocked
  const retry = await consumeAndExecute(db, builderPrincipal, req, {
    permitId: issued.permit.permit_id,
    executorId: "service.broker",
    adapter: createLocalTestAdapter(),
  });
  assert.equal(retry.ok, false);
  assert.equal(retry.reason, "permit_not_issued_or_replayed");
});

test("CAO: enforces independent finding, active hold blocking execution, and verified hold release", async () => {
  const db = createTestD1();
  const req = baseMutationRequest({ request_id: "req.cao", idempotency_key: "idem-cao-0001" });
  const decision = { effect: "allow", reason: "delegated_mutation_permitted", policy_version: POLICY_VERSION };
  const issued = await issuePermit(db, builderPrincipal, req, decision, {
    executorId: "service.broker",
    credentialScope: ["repo:write:office"],
  });

  // Delivery agent cannot record CAO finding
  assert.equal((await recordCaoFinding(db, builderPrincipal, { title: "fake finding", severity: "low", evidence_digest: DIGEST_A })).reason, "cao_authority_required");

  // CAO records finding and activates hold
  const finding = await recordCaoFinding(db, caoPrincipal, {
    project_id: "office",
    resource: "repo:office",
    severity: "high",
    title: "Suspicious mutation detected",
    evidence_digest: DIGEST_A,
    quarantine: true,
  });
  assert.equal(finding.ok, true);
  assert.equal(finding.quarantined, true);

  const hold = await activateCaoHold(db, caoPrincipal, { finding_id: finding.finding_id, resource: "repo:office" });
  assert.equal(hold.ok, true);

  // Hold blocks execution even with an already-issued valid permit
  const blocked = await consumeAndExecute(db, builderPrincipal, req, {
    permitId: issued.permit.permit_id,
    executorId: "service.broker",
    adapter: createLocalTestAdapter(),
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "cao_hold_active");

  // Builder cannot self-verify or release hold
  assert.equal((await recordVerification(db, builderPrincipal, { subject_type: "hold", subject_id: hold.hold_id, result: "pass", evidence_digest: DIGEST_B })).reason, "independent_verifier_role_required");
  assert.equal((await releaseCaoHold(db, builderPrincipal, { hold_id: hold.hold_id, verification_id: "fake" })).reason, "cao_authority_required");

  // Independent verification allows CAO to release hold
  const ver = await recordVerification(db, caoPrincipal, { subject_type: "hold", subject_id: hold.hold_id, result: "pass", evidence_digest: DIGEST_B });
  assert.equal(ver.ok, true);
  const released = await releaseCaoHold(db, caoPrincipal, { hold_id: hold.hold_id, verification_id: ver.verification_id });
  assert.equal(released.ok, true);

  // Execution now succeeds
  const after = await consumeAndExecute(db, builderPrincipal, req, {
    permitId: issued.permit.permit_id,
    executorId: "service.broker",
    adapter: createLocalTestAdapter(),
  });
  assert.equal(after.ok, true);
  assert.equal(after.receipt.outcome, "succeeded");
});

test("Worker end-to-end HTTP flow with fixed write_leases bind and revocation check", async () => {
  const db = createTestD1();
  const futureExp = Math.floor(Date.now() / 1000) + 3600;
  const authHeader = await makeBearer({
    iss: "postlain-office",
    aud: "postlain-office-runtime",
    sub: "agent.builder",
    type: "agent",
    role: "builder",
    org: "postlain",
    projects: ["office"],
    permissions: ["resource:read", "resource:write:repo:office"],
    delegated_actions: ["repo.contents.update"],
    jti: "jti.http.1",
    exp: futureExp,
  });

  // Seed valid write lease (6 columns)
  db.raw.prepare(
    "INSERT INTO write_leases (organization_id, project_id, resource, holder_id, lease_id, expires_at, fencing_token) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run("postlain", "office", "repo:office", "agent.builder", "lease.1", "2030-01-01T00:00:00Z", 1);

  const reqBody = baseMutationRequest({
    request_id: "req.http.1",
    idempotency_key: "idem-http-0001",
    lease_id: "lease.1",
    fencing_token: 1,
  });

  const env = { DB: db, AUTH_HMAC_SECRET: SECRET };
  const policyRes = await worker.fetch(new Request("https://office.test/v1/policy/evaluate", {
    method: "POST",
    headers: { authorization: authHeader, "content-type": "application/json" },
    body: JSON.stringify(reqBody),
  }), env);
  assert.equal(policyRes.status, 200);
  const decision = await policyRes.json();
  assert.equal(decision.effect, "allow");

  // Issue permit via HTTP
  const permitRes = await worker.fetch(new Request("https://office.test/v1/broker/permits", {
    method: "POST",
    headers: { authorization: authHeader, "content-type": "application/json" },
    body: JSON.stringify({
      request: reqBody,
      decision,
      executor_id: "service.broker",
      credential_scope: ["repo:write:office"],
    }),
  }), env);
  assert.equal(permitRes.status, 201);
  const permitData = await permitRes.json();
  assert.equal(permitData.ok, true);

  // Execute via HTTP
  const execRes = await worker.fetch(new Request("https://office.test/v1/broker/execute", {
    method: "POST",
    headers: { authorization: authHeader, "content-type": "application/json" },
    body: JSON.stringify({
      request: reqBody,
      permit_id: permitData.permit.permit_id,
      executor_id: "service.broker",
      required_credential_scope: ["repo:write:office"],
    }),
  }), env);
  assert.equal(execRes.status, 200);
  const execData = await execRes.json();
  assert.equal(execData.ok, true);
  assert.equal(execData.receipt.outcome, "succeeded");
});
