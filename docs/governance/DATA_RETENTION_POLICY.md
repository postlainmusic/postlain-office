# Data Retention and Deletion Policy

**Status:** Phase 0 policy baseline. Numeric retention periods are a pre-production legal and operational gate.

## Principles
- Collect and retain only what is necessary for an identified Office purpose.
- Classification, scope, access control and retention travel with data and derived artifacts.
- Provider payloads are not archived by default. Store compact results, references, provenance and evidence needed for task continuity and audit.
- Secrets and Restricted values are never stored in ordinary messages, memory, artifacts or logs.
- Retention is not extended merely because storage is cheap or data may be useful later.
- User deletion and legal obligations are reconciled with audit integrity and backup lifecycle; do not silently rewrite historical audit evidence.

## Category rules

| Data category | Default handling | Deletion / expiry trigger |
|---|---|---|
| Provider raw prompts/responses | Ephemeral processing; persist only minimized content required for a task or evidence | Task completion/expiry or provider retention boundary |
| Task state and handoffs | Retain while active; preserve concise accepted outcome and provenance after closure | Project retention schedule or authorized deletion |
| User-private memory | Separate user scope; no organization reuse by default | User deletion request or configured validity expiry |
| Project/organization memory | Versioned, provenance-bearing, scoped; stale/disputed items are not silently erased | Supersession, project closure schedule, or authorized deletion |
| Artifacts | Store references/digests where possible; binary only when needed | Artifact expiry, project schedule, or authorized deletion |
| Audit/security events | Append-oriented, minimized, tamper-evident; no secret payloads | Approved audit retention schedule and legal hold process |
| Credentials and tokens | Dedicated secret store only; never ordinary data tables/logs | Immediate revocation/rotation on expiry, compromise or access removal |
| Backups and snapshots | Encrypted, access-restricted, bounded lifecycle | Backup TTL and restore-validation lifecycle |

## Deletion workflow
1. Authenticate requester and verify authority over the data scope.
2. Locate primary records, derived indexes, caches, artifacts, provider copies where controllable, and backups.
3. Apply deletion or cryptographic erasure where appropriate; where immutable audit retention is required, retain only the minimum lawful audit tombstone/reference.
4. Record a deletion event without copying deleted sensitive content into the audit trail.
5. Propagate deletion to derived indexes and caches; expire backup copies under the approved schedule.
6. Verify completion and record any provider/system limitation. Never claim deletion from an external provider without evidence.

## Numeric schedule and legal review
Exact retention periods depend on data category, purpose, provider terms, applicable Vietnamese law and any other jurisdiction implicated by the deployment. They must be approved by the Owner with qualified legal/privacy review before production data is collected. Until then, production use of personal, sensitive or regulated data is blocked; synthetic/minimized test data only. No agent may invent a retention period or extend one unilaterally.

## Runtime acceptance gates
Before production, test access-scoped deletion, derived-index/cache propagation, backup expiry, legal hold handling, provider deletion limitations, audit minimization, restore behavior, and evidence-backed deletion reporting.
