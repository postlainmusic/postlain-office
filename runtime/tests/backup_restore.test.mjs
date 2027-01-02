import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { createTestD1 } from "./d1_harness.mjs";

const TABLES = [
  "revoked_tokens",
  "artifacts",
  "destinations",
  "egress_purpose_rules",
  "payload_reviews",
  "egress_grants",
  "approvals",
  "write_leases",
  "cao_holds",
  "broker_permits",
  "audit_events",
  "policy_decisions",
  "egress_decisions",
  "spend_authorizations",
  "idempotency_records",
  "execution_receipts",
  "cao_findings",
  "verification_records",
  "broker_permit_bindings",
];

function seedRepresentativeData(db) {
  db.exec(`
    INSERT INTO revoked_tokens (token_id, reason_code)
    VALUES ('tok-revoked-1', 'operator_revoked');

    INSERT INTO artifacts (artifact_id, organization_id, project_id, classification, digest)
    VALUES ('art-1', 'org-1', 'proj-1', 'internal', 'sha256:aaa111');

    INSERT INTO destinations (url, destination_type, enabled)
    VALUES ('https://api.example.com/v1', 'ai_provider', 1);

    INSERT INTO egress_purpose_rules (destination_url, purpose, enabled)
    VALUES ('https://api.example.com/v1', 'inference', 1);

    INSERT INTO payload_reviews (organization_id, project_id, payload_digest, state, reviewer_service_id, expires_at)
    VALUES ('org-1', 'proj-1', 'sha256:bbb222', 'verified', 'svc-minimizer-1', '2099-01-01T00:00:00Z');

    INSERT INTO egress_grants (grant_id, organization_id, destination_url, purpose, max_classification, approver_type, approver_role, state, expires_at)
    VALUES ('grant-1', 'org-1', 'https://api.example.com/v1', 'inference', 'internal', 'human', 'owner', 'approved', '2099-01-01T00:00:00Z');

    INSERT INTO approvals (approval_id, organization_id, state, approver_id, approver_type, approver_role, request_digest, expires_at)
    VALUES ('appr-1', 'org-1', 'approved', 'owner-1', 'human', 'owner', 'sha256:req111', '2099-01-01T00:00:00Z');

    INSERT INTO write_leases (organization_id, project_id, resource, holder_id, lease_id, expires_at, fencing_token)
    VALUES ('org-1', 'proj-1', 'task:42', 'agent-1', 'lease-1', '2099-01-01T00:00:00Z', 7);

    INSERT INTO spend_authorizations (authorization_id, organization_id, project_id, provider, product, purpose, scope_resource, currency, ceiling_amount, spent_amount, approver_id, approver_type, approver_role, state, valid_from, expires_at)
    VALUES ('spend-1', 'org-1', 'proj-1', 'local', 'none', 'testing', 'task:42', 'USD', 0, 0, 'owner-1', 'human', 'owner', 'approved', '2026-01-01T00:00:00Z', '2099-01-01T00:00:00Z');

    INSERT INTO egress_decisions (egress_decision_id, organization_id, project_id, correlation_id, destination_url, purpose, payload_digest, payload_classification, effect, reason_code, policy_version)
    VALUES ('egdec-1', 'org-1', 'proj-1', 'corr-1', 'https://api.example.com/v1', 'inference', 'sha256:bbb222', 'internal', 'allow', 'egress_allowed', 'v1');

    INSERT INTO policy_decisions (decision_id, organization_id, project_id, correlation_id, principal_id, action, action_family, resource, request_digest, effect, reason_code, policy_version, egress_decision_id)
    VALUES ('dec-1', 'org-1', 'proj-1', 'corr-1', 'agent-1', 'task.update', 'mutation', 'task:42', 'sha256:req111', 'allow', 'allowed', 'v1', 'egdec-1');

    INSERT INTO broker_permits (permit_id, request_digest, decision_id, principal_id, executor_id, scope_json, action, resource, credential_scope_json, nonce, idempotency_key, issued_at, expires_at, state)
    VALUES ('permit-1', 'sha256:req111', 'dec-1', 'agent-1', 'exec-local', '{"org":"org-1","project":"proj-1"}', 'task.update', 'task:42', '[]', 'nonce-1', 'idem-1', '2026-12-31T00:00:00Z', '2099-01-01T00:00:00Z', 'consumed');

    INSERT INTO broker_permit_bindings (permit_id, organization_id, project_id, request_id, correlation_id, parameters_digest, policy_version, approval_id, consumed_at, execution_id)
    VALUES ('permit-1', 'org-1', 'proj-1', 'req-1', 'corr-1', 'sha256:par111', 'v1', 'appr-1', '2026-12-31T00:01:00Z', 'exec-1');

    INSERT INTO idempotency_records (idempotency_key, organization_id, permit_id, execution_id, request_digest, state)
    VALUES ('idem-1', 'org-1', 'permit-1', 'exec-1', 'sha256:req111', 'succeeded');

    INSERT INTO execution_receipts (execution_id, permit_id, organization_id, project_id, correlation_id, request_id, idempotency_key, principal_id, executor_id, adapter_id, action, resource, request_digest, outcome, reason_code, output_digest, started_at, completed_at)
    VALUES ('exec-1', 'permit-1', 'org-1', 'proj-1', 'corr-1', 'req-1', 'idem-1', 'agent-1', 'exec-local', 'local-deterministic', 'task.update', 'task:42', 'sha256:req111', 'succeeded', 'ok', 'sha256:out111', '2026-12-31T00:01:00Z', '2026-12-31T00:01:01Z');

    INSERT INTO cao_findings (finding_id, organization_id, project_id, resource, severity, title, evidence_digest, reporter_id, reporter_role, quarantined, state)
    VALUES ('find-1', 'org-1', 'proj-1', 'task:42', 'low', 'Sample finding', 'sha256:ev111', 'cao-1', 'cao', 0, 'open');

    INSERT INTO cao_holds (hold_id, organization_id, resource, state, finding_id)
    VALUES ('hold-1', 'org-1', 'task:42', 'active', 'find-1');

    INSERT INTO verification_records (verification_id, organization_id, subject_type, subject_id, verifier_id, verifier_role, result, evidence_digest)
    VALUES ('ver-1', 'org-1', 'execution', 'exec-1', 'qa-1', 'qa', 'pass', 'sha256:ver111');

    INSERT INTO audit_events (event_id, organization_id, correlation_id, actor_id, event_type, decision, reason_code, policy_version, payload_digest)
    VALUES ('evt-1', 'org-1', 'corr-1', 'agent-1', 'broker.execute', 'allow', 'ok', 'v1', 'sha256:req111');
  `);
}

test("SQLite/D1 backup and restore preserves all tables, records, and constraints", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "postlain-d1-backup-"));
  const backupPath = join(dir, "backup.sqlite");
  const restoredPath = join(dir, "restored.sqlite");

  const d1 = createTestD1();
  const source = d1.raw;
  let restored;

  t.after(() => {
    restored?.close();
    source.close();
    rmSync(dir, { recursive: true, force: true });
  });

  seedRepresentativeData(source);

  // Create a consistent point-in-time backup using VACUUM INTO
  const escapedBackupPath = backupPath.replaceAll("'", "''");
  source.exec(`VACUUM INTO '${escapedBackupPath}'`);
  assert.equal(existsSync(backupPath), true, "backup file must exist");

  // Restore into a brand-new database file
  copyFileSync(backupPath, restoredPath);
  restored = new DatabaseSync(restoredPath);
  restored.exec("PRAGMA foreign_keys = ON;");

  // Verify SQLite integrity and foreign key consistency on restored DB
  const integrity = restored.prepare("PRAGMA integrity_check").get();
  assert.equal(integrity.integrity_check, "ok");
  const fkErrors = restored.prepare("PRAGMA foreign_key_check").all();
  assert.deepEqual(fkErrors, []);

  // Verify row counts match across every table
  for (const table of TABLES) {
    const srcCount = source.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
    const dstCount = restored.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
    assert.equal(dstCount, srcCount, `row count mismatch for ${table}`);
    assert.ok(dstCount >= 1, `expected at least 1 row in ${table}`);
  }

  // Verify representative key records match
  assert.deepEqual(
    restored.prepare("SELECT permit_id, request_digest, nonce, idempotency_key, state FROM broker_permits WHERE permit_id = ?").get("permit-1"),
    source.prepare("SELECT permit_id, request_digest, nonce, idempotency_key, state FROM broker_permits WHERE permit_id = ?").get("permit-1"),
  );
  assert.deepEqual(
    restored.prepare("SELECT execution_id, permit_id, outcome, output_digest FROM execution_receipts WHERE execution_id = ?").get("exec-1"),
    source.prepare("SELECT execution_id, permit_id, outcome, output_digest FROM execution_receipts WHERE execution_id = ?").get("exec-1"),
  );
  assert.deepEqual(
    restored.prepare("SELECT finding_id, severity, reporter_role, state FROM cao_findings WHERE finding_id = ?").get("find-1"),
    source.prepare("SELECT finding_id, severity, reporter_role, state FROM cao_findings WHERE finding_id = ?").get("find-1"),
  );

  // Verify restored DB remains usable for new reads and writes
  restored.prepare(
    "INSERT INTO audit_events (event_id, organization_id, correlation_id, actor_id, event_type, decision, reason_code, policy_version, payload_digest) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).run("evt-post-restore", "org-1", "corr-2", "operator-1", "db.restore.verify", "allow", "restored_ok", "v1", "sha256:rst111");
  const postRestore = restored.prepare("SELECT reason_code FROM audit_events WHERE event_id = ?").get("evt-post-restore");
  assert.equal(postRestore?.reason_code, "restored_ok");

  // Verify restored DB still enforces foreign key, unique, and CHECK constraints
  assert.throws(
    () => restored.prepare("INSERT INTO egress_purpose_rules (destination_url, purpose, enabled) VALUES (?, ?, ?)").run("https://missing.example.com", "inference", 1),
    /FOREIGN KEY constraint failed/i,
  );
  assert.throws(
    () => restored.prepare("INSERT INTO broker_permit_bindings (permit_id, organization_id, project_id, request_id, correlation_id, parameters_digest, policy_version) VALUES (?, ?, ?, ?, ?, ?, ?)").run("permit-missing", "org-1", "proj-1", "req-x", "corr-x", "sha256:x", "v1"),
    /FOREIGN KEY constraint failed/i,
  );
  assert.throws(
    () => restored.prepare("INSERT INTO broker_permits (permit_id, request_digest, decision_id, principal_id, executor_id, scope_json, action, resource, credential_scope_json, nonce, idempotency_key, issued_at, expires_at, state) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run("permit-dup", "sha256:req2", "dec-1", "agent-1", "exec-local", "{}", "task.update", "task:42", "[]", "nonce-1", "idem-dup", "2026-12-31T00:00:00Z", "2099-01-01T00:00:00Z", "issued"),
    /UNIQUE constraint failed/i,
  );
  assert.throws(
    () => restored.prepare("INSERT INTO artifacts (artifact_id, organization_id, project_id, classification, digest) VALUES (?, ?, ?, ?, ?)").run("art-bad", "org-1", "proj-1", "top_secret", "sha256:bad"),
    /CHECK constraint failed/i,
  );
});
