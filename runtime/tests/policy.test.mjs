import test from "node:test";
import assert from "node:assert/strict";
import { evaluateAction, evaluateEgress, scopeMatches } from "../src/policy.mjs";

const principal = {
  id: "agent.builder", type: "agent", organizationId: "postlain",
  projects: ["office"], permissions: ["resource:read", "resource:write:repo:office"],
  delegatedActions: ["repo.contents.update"],
};

test("scope is bound to authenticated organization and project", () => {
  assert.equal(scopeMatches(principal, { organization_id: "postlain", project_id: "office" }), true);
  assert.equal(scopeMatches(principal, { organization_id: "other", project_id: "office" }), false);
  assert.equal(scopeMatches(principal, { organization_id: "postlain", project_id: "other" }), false);
});

test("read authorization uses signed principal permissions, not caller booleans", () => {
  const req = { request_id: "r1", correlation_id: "c1", action_family: "read_existing_resource", action: "repo.read", resource: "repo:office", parameters: {}, idempotency_key: "idempotency-001", scope: { organization_id: "postlain", project_id: "office" } };
  assert.equal(evaluateAction(principal, req, { policyCurrent: true }).effect, "allow");
  assert.equal(evaluateAction({ ...principal, permissions: [] }, req, { policyCurrent: true }).reason, "read_permission_missing");
});

test("mutations require write permission, lease and recovery plan", () => {
  const req = { request_id: "r2", correlation_id: "c2", action_family: "mutate_existing_resource", action: "repo.contents.update", resource: "repo:office", parameters: {}, idempotency_key: "idempotency-002", recovery_plan: "restore previous commit", scope: { organization_id: "postlain", project_id: "office" } };
  assert.equal(evaluateAction(principal, req, { policyCurrent: true, singleWriterLeaseValid: true }).effect, "allow");
  assert.equal(evaluateAction(principal, req, { policyCurrent: true }).reason, "single_writer_lease_missing");
  assert.equal(evaluateAction(principal, req, { policyCurrent: true, singleWriterLeaseValid: true, activeCaoHold: true }).reason, "cao_hold_active");
});

test("owner-reserved actions and unknown actions fail closed", () => {
  const req = { request_id: "r3", correlation_id: "c3", action_family: "new_spend_or_billable_usage", action: "provider.api.call", resource: "provider:x", parameters: {}, idempotency_key: "idempotency-003", scope: { organization_id: "postlain" } };
  assert.equal(evaluateAction(principal, req, { policyCurrent: true }).effect, "deny");
  assert.equal(evaluateAction(principal, { ...req, action_family: "unknown" }, { policyCurrent: true }).reason, "unknown_action");
});

test("egress derives classification from trusted artifact metadata and requires trusted minimization", () => {
  const req = { destination: "https://provider.example/v1", purpose: "public-docs", correlation_id: "c4", artifact_ids: ["a1"], payload_digest: "sha256:" + "a".repeat(64), scope: { organization_id: "postlain" } };
  const trusted = { destination: { url: req.destination, enabled: 1 }, purposeAllowed: true, artifacts: [{ artifact_id: "a1", classification: "public" }], payloadReview: { state: "verified", payload_digest: req.payload_digest } };
  assert.equal(evaluateEgress(principal, req, trusted).effect, "allow");
  assert.equal(evaluateEgress(principal, req, { ...trusted, payloadReview: null }).reason, "trusted_minimization_attestation_missing");
});

test("prototype property names are not valid data classifications", () => {
  const req = { destination: "https://provider.example/v1", purpose: "public-docs", correlation_id: "c6", artifact_ids: ["a3"], payload_digest: "sha256:" + "c".repeat(64), scope: { organization_id: "postlain" } };
  for (const classification of ["toString", "constructor", "__proto__"]) {
    const trusted = { destination: { url: req.destination, enabled: 1 }, purposeAllowed: true, artifacts: [{ artifact_id: "a3", classification }], payloadReview: { state: "verified", payload_digest: req.payload_digest } };
    assert.equal(evaluateEgress(principal, req, trusted).effect, "deny");
  }
});

test("restricted data always blocks egress, even with an otherwise valid destination", () => {
  const req = { destination: "https://provider.example/v1", purpose: "public-docs", correlation_id: "c5", artifact_ids: ["a2"], payload_digest: "sha256:" + "b".repeat(64), scope: { organization_id: "postlain" } };
  const trusted = { destination: { url: req.destination, enabled: 1 }, purposeAllowed: true, artifacts: [{ artifact_id: "a2", classification: "restricted" }], payloadReview: { state: "verified", payload_digest: req.payload_digest } };
  assert.equal(evaluateEgress(principal, req, trusted).reason, "restricted_data_egress_prohibited");
});
