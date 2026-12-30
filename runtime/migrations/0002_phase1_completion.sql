-- Phase 1 Runtime Foundation Completion (additive, rollback-safe)
-- Adds durable tables for composed PDP decisions, trusted Owner spend
-- authorizations (IR-02), idempotency reservation ledger (IR-01 runtime),
-- execution receipts, independent CAO findings, and verification records.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS policy_decisions (
  decision_id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  project_id TEXT NOT NULL DEFAULT '',
  correlation_id TEXT NOT NULL,
  principal_id TEXT NOT NULL,
  action TEXT NOT NULL,
  action_family TEXT NOT NULL,
  resource TEXT NOT NULL,
  request_digest TEXT NOT NULL,
  effect TEXT NOT NULL CHECK (effect IN ('allow','deny','require_approval')),
  reason_code TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  egress_decision_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_policy_decisions_org ON policy_decisions(organization_id, created_at);
CREATE INDEX IF NOT EXISTS idx_policy_decisions_corr ON policy_decisions(correlation_id);

CREATE TABLE IF NOT EXISTS egress_decisions (
  egress_decision_id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  project_id TEXT NOT NULL DEFAULT '',
  correlation_id TEXT NOT NULL,
  destination_url TEXT NOT NULL,
  purpose TEXT NOT NULL,
  payload_digest TEXT NOT NULL,
  payload_classification TEXT,
  effect TEXT NOT NULL CHECK (effect IN ('allow','deny')),
  reason_code TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_egress_decisions_org ON egress_decisions(organization_id, created_at);

CREATE TABLE IF NOT EXISTS spend_authorizations (
  authorization_id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  project_id TEXT NOT NULL DEFAULT '',
  provider TEXT NOT NULL,
  product TEXT NOT NULL,
  purpose TEXT NOT NULL,
  scope_resource TEXT NOT NULL,
  currency TEXT NOT NULL,
  ceiling_amount INTEGER NOT NULL CHECK (ceiling_amount >= 0),
  spent_amount INTEGER NOT NULL DEFAULT 0 CHECK (spent_amount >= 0),
  approver_id TEXT NOT NULL,
  approver_type TEXT NOT NULL CHECK (approver_type IN ('human')),
  approver_role TEXT NOT NULL CHECK (approver_role IN ('owner')),
  state TEXT NOT NULL CHECK (state IN ('approved','revoked','expired','exhausted')),
  valid_from TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_spend_auth_org ON spend_authorizations(organization_id, state);

CREATE TABLE IF NOT EXISTS idempotency_records (
  idempotency_key TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  permit_id TEXT NOT NULL,
  execution_id TEXT NOT NULL UNIQUE,
  request_digest TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('reserved','succeeded','failed','uncertain')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_idempotency_org ON idempotency_records(organization_id, state);

CREATE TABLE IF NOT EXISTS execution_receipts (
  execution_id TEXT PRIMARY KEY,
  permit_id TEXT NOT NULL UNIQUE,
  organization_id TEXT NOT NULL,
  project_id TEXT NOT NULL DEFAULT '',
  correlation_id TEXT NOT NULL,
  request_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  principal_id TEXT NOT NULL,
  executor_id TEXT NOT NULL,
  adapter_id TEXT NOT NULL,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  request_digest TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('succeeded','failed','uncertain')),
  reason_code TEXT NOT NULL,
  output_digest TEXT,
  started_at TEXT NOT NULL,
  completed_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_receipts_org ON execution_receipts(organization_id, completed_at);

CREATE TABLE IF NOT EXISTS cao_findings (
  finding_id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  project_id TEXT NOT NULL DEFAULT '',
  resource TEXT,
  severity TEXT NOT NULL CHECK (severity IN ('low','medium','high','critical')),
  title TEXT NOT NULL,
  evidence_digest TEXT NOT NULL,
  reporter_id TEXT NOT NULL,
  reporter_role TEXT NOT NULL CHECK (reporter_role IN ('cao')),
  quarantined INTEGER NOT NULL DEFAULT 0 CHECK (quarantined IN (0,1)),
  state TEXT NOT NULL CHECK (state IN ('open','verified_remediated','escalated')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_cao_findings_org ON cao_findings(organization_id, state);

CREATE TABLE IF NOT EXISTS verification_records (
  verification_id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  subject_type TEXT NOT NULL CHECK (subject_type IN ('execution','finding','hold')),
  subject_id TEXT NOT NULL,
  verifier_id TEXT NOT NULL,
  verifier_role TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('pass','fail','inconclusive')),
  evidence_digest TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_verification_subject ON verification_records(subject_type, subject_id);

-- Extend broker permit metadata via sidecar table to preserve 0001 compatibility
-- without destructive ALTERs on existing D1 tables.
CREATE TABLE IF NOT EXISTS broker_permit_bindings (
  permit_id TEXT PRIMARY KEY REFERENCES broker_permits(permit_id),
  organization_id TEXT NOT NULL,
  project_id TEXT NOT NULL DEFAULT '',
  request_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,
  parameters_digest TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  approval_id TEXT,
  consumed_at TEXT,
  execution_id TEXT
);
