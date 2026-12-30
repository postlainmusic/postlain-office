PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS revoked_tokens (
  token_id TEXT PRIMARY KEY,
  revoked_at TEXT NOT NULL DEFAULT (datetime('now')),
  reason_code TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS artifacts (
  artifact_id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  project_id TEXT NOT NULL DEFAULT '',
  classification TEXT NOT NULL CHECK (classification IN ('public','internal','confidential','restricted')),
  digest TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_artifacts_org ON artifacts(organization_id, artifact_id);

CREATE TABLE IF NOT EXISTS destinations (
  url TEXT PRIMARY KEY,
  destination_type TEXT NOT NULL CHECK (destination_type IN ('ai_provider','website','webhook','external_tool','file_host')),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0,1))
);

CREATE TABLE IF NOT EXISTS egress_purpose_rules (
  destination_url TEXT NOT NULL REFERENCES destinations(url),
  purpose TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0,1)),
  PRIMARY KEY(destination_url, purpose)
);

CREATE TABLE IF NOT EXISTS payload_reviews (
  organization_id TEXT NOT NULL,
  project_id TEXT NOT NULL DEFAULT '',
  payload_digest TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('pending','verified','rejected','expired')),
  reviewer_service_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (organization_id, project_id, payload_digest)
);

CREATE TABLE IF NOT EXISTS egress_grants (
  grant_id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  destination_url TEXT NOT NULL REFERENCES destinations(url),
  purpose TEXT NOT NULL,
  max_classification TEXT NOT NULL CHECK (max_classification IN ('internal','confidential')),
  approver_type TEXT NOT NULL CHECK (approver_type IN ('human','service')),
  approver_role TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('pending','approved','rejected','revoked','expired')),
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS approvals (
  approval_id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('pending','approved','rejected','expired','revoked','consumed','blocked_owner_authorization')),
  approver_id TEXT NOT NULL,
  approver_type TEXT NOT NULL CHECK (approver_type IN ('human','agent','service')),
  approver_role TEXT NOT NULL,
  request_digest TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS write_leases (
  organization_id TEXT NOT NULL,
  project_id TEXT,
  resource TEXT NOT NULL,
  holder_id TEXT NOT NULL,
  lease_id TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  fencing_token INTEGER NOT NULL CHECK (fencing_token > 0),
  PRIMARY KEY (organization_id, project_id, resource)
);

CREATE TABLE IF NOT EXISTS cao_holds (
  hold_id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  resource TEXT,
  state TEXT NOT NULL CHECK (state IN ('active','released')),
  finding_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  released_at TEXT
);

CREATE TABLE IF NOT EXISTS broker_permits (
  permit_id TEXT PRIMARY KEY,
  request_digest TEXT NOT NULL,
  decision_id TEXT NOT NULL,
  principal_id TEXT NOT NULL,
  executor_id TEXT NOT NULL,
  scope_json TEXT NOT NULL,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  credential_scope_json TEXT NOT NULL,
  nonce TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  issued_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('issued','consumed','revoked','expired'))
);

CREATE TABLE IF NOT EXISTS audit_events (
  event_id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  decision TEXT NOT NULL,
  reason_code TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  payload_digest TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_org_time ON audit_events(organization_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_correlation ON audit_events(correlation_id);
