# Acceptance Criteria

These criteria define what must be demonstrated before Office capabilities can be described as working.

## Phase 0: Architecture, governance and contract readiness

Phase 0 proves that the product boundaries, authority model, threat model, contracts, policies, operating ownership and acceptance method are coherent and testable. It does **not** claim that the production runtime or provider integrations already enforce them.

- [x] Product/system boundaries and hybrid organization model are documented in the canonical context, product vision, README and organization model.
- [x] Director delegated authority, reserved Owner boundaries, 24-hour delivery/deadline semantics and no-spend doctrine are documented in operating policy, organization model, approval contract and repository instructions.
- [x] CAO mandate, independence, finding lifecycle, hold powers, limitations and Owner escalation are documented in the CAO charter and architecture.
- [x] Confidentiality classes, egress decision requirements, classification inheritance and no-downgrade rules are documented in Security and Data Architecture.
- [x] Data retention/deletion principles and category handling are documented. Exact numeric periods remain a pre-production legal/privacy approval gate, not an invented value.
- [x] CAP, Agent, Task, Memory, Approval, Policy Decision, Egress Decision, Execution, Broker Permit, Execution Receipt, Verification Record, CAO Finding, Change Record, Portfolio Allocation and Audit Event have versioned JSON Schema Draft 2020-12 contracts.
- [x] CAP v1.0 delivery, identity, replay, ordering, serialization, payload, pagination, streaming and cancellation semantics have a decision baseline. Provider-specific signature/key details remain an adapter qualification gate.
- [x] Action and egress policy matrices use deny-by-default semantics and explicit fail-closed conditions.
- [x] Change governance, research/adoption lifecycle, decision classes and rollback evidence are defined.
- [x] Portfolio scheduling, capacity exhaustion, starvation review, single-writer ownership and resource allocation evidence are defined.
- [x] Evidence-based quality, independent verification, critical-defect blockers and agent performance management are defined.
- [x] Threat scenarios and required controls are mapped, including prompt injection, data leakage, provider spoofing, bypass, replay, audit tampering, CAO suppression, supply chain and resource abuse.
- [x] Deployment environments, release/rollback, operational ownership, Cloudflare-first zero-new-spend envelope and provider qualification gates are documented.
- [x] Contributor instructions require the relevant canonical policy, contracts, threat and operations specifications.
- [x] Schema, policy, broker and governance reference conformance suites run in CI. The run result and exact test count are recorded in the Phase 0 audit.
- [ ] Independent architecture/security review by a reviewer other than the author is recorded, with findings resolved or explicitly accepted by the Owner. This is the remaining formal Phase 0 acceptance gate.

### Explicitly deferred to later runtime phases

The following are not Phase 0 documentation blockers, but they are hard implementation/release gates and must not be claimed as working before demonstrated:
- Server-side identity, tenant isolation, authorization and policy enforcement.
- Atomic one-time permit consumption, cryptographic key lifecycle, durable idempotency and broker bypass resistance.
- Live CAO hold/stop enforcement and tamper-resistant audit storage.
- Provider-specific callback authentication, real adapter conformance, quota observation and revocation.
- Real deletion propagation, backup/restore, incident exercises, load testing and production rollback.

A schema or pure reference evaluator proves contract shape/logic only. It does not prove runtime isolation, deployed enforcement or real external side effects.

## Phase 1: Foundation

- [ ] Human identity and organization membership are enforced server-side. *(Partial: local HMAC bootstrap token verification and org/project scoping are tested in `runtime/tests/security.test.mjs` and `runtime/tests/phase1_integration.test.mjs`; Google OIDC / external IdP login, key rotation, and asymmetric JWT signing remain open.)*
- [x] Agent identity is distinct from provider session identity. *(Local runtime: principal `type`, `sub`, `org`, `projects`, and `jti` revocation are verified independently in `runtime/src/security.mjs` and tested in `runtime/tests/security.test.mjs`.)*
- [x] Durable data model and migrations are tested. *(Local SQLite/D1: `runtime/migrations/0001_foundation.sql` and `0002_phase1_completion.sql` are exercised by `runtime/tests/phase1_integration.test.mjs` and `runtime/tests/backup_restore.test.mjs` via commit `b7a5aac`; production Cloudflare D1 provisioning remains open.)*
- [x] API authorization and tenant isolation tests pass. *(Local runtime: fail-closed policy, egress composition, spend authorization, and cross-org/project isolation are tested in `runtime/tests/policy.test.mjs`, `runtime/tests/security.test.mjs`, and `runtime/tests/phase1_integration.test.mjs`.)*
- [x] Event idempotency, deduplication, and retry behavior are tested. *(Local runtime: atomic permit consumption, nonce uniqueness, and `idempotency_records` reservation are tested in `runtime/tests/phase1_integration.test.mjs` against the deterministic local adapter `runtime/src/adapter.mjs`.)*
- [x] Audit records are created for consequential actions. *(Local runtime: fail-closed `audit_events`, `policy_decisions`, `egress_decisions`, `execution_receipts`, `cao_findings`, and `verification_records` writes are tested in `runtime/tests/phase1_integration.test.mjs`.)*
- [x] Backup and restore are demonstrated. *(Local SQLite/D1: `VACUUM INTO` snapshot, restore to a new DB file, integrity/FK checks, row-count and record parity, post-restore read/write usability, and constraint enforcement are tested in `runtime/tests/backup_restore.test.mjs`; production Cloudflare D1 backup/restore remains an Owner-gated deployment check.)*

## Phase 2: Office Web

- [ ] Workspace, project, task, and agent views use real backend state.
- [ ] Offline, expired, busy, and session-based agents are represented accurately.
- [ ] Approval and blocker states are visible.
- [ ] UI does not simulate agent presence or collaboration.

## Phase 3: First real integrations

- [ ] At least two independently connected agents can authenticate to the same Office organization.
- [ ] They exchange actual messages through CAP.
- [ ] One agent can offer or assign a task to another under policy.
- [ ] The receiving agent can accept, decline, or request clarification.
- [ ] A result and artifact reference return with correlation preserved.
- [ ] Provider failure, timeout, duplicate delivery, and revocation are tested.
- [ ] Adapter capability claims are backed by conformance evidence.

## Phase 4: Organization Engine

- [ ] Director and Project Manager workflows create traceable assignments.
- [ ] Peer consultation and objections are recorded.
- [ ] Role boundaries and escalation rules are enforced.
- [ ] Collaboration loops terminate within configured budgets.

## Phase 5: Shared Memory

- [ ] All five memory scopes are enforced.
- [ ] Provenance and freshness are visible to retrieval consumers.
- [ ] Conflicts are surfaced instead of silently overwritten.
- [ ] User memory cannot leak through project or organization context.
- [ ] Memory promotion and deletion lifecycle are tested.

## Phase 6: Harness and Governance

- [ ] Unauthorized actions are blocked server-side.
- [ ] Agents cannot self-approve gated actions.
- [ ] Approval is bound to exact action parameters.
- [ ] Revocation and emergency stop work as specified.
- [ ] Audit trail links request, policy, approval, execution, and verification.
- [ ] Partial side effects and uncertain outcomes are visible.

## Phase 7: Collective Intelligence

- [ ] Independent review is distinguishable from agent consensus.
- [ ] Evaluation measures capability, defect detection, reliability, latency, and cost.
- [ ] Evaluation datasets and scoring rules are versioned.
- [ ] Performance claims are supported by reproducible comparisons.

## Production release gate

- [ ] Security review and threat-model mitigations are complete.
- [ ] Load, latency, reliability, and cost budgets are tested.
- [ ] Monitoring, alerting, incident response, and operator runbooks exist.
- [ ] Retention, deletion, backup, and restore are validated.
- [ ] Rollback and emergency shutdown are demonstrated.
- [ ] Human Owner explicitly accepts the release.

A checklist item is not complete because a document says it is complete. Each checked item requires a linked test, record, or other inspectable evidence.


## Phase 0 automation evidence

- [x] Complete Phase 0 schema, policy, broker, governance and repository consistency suite passed in GitHub Actions run #27 on commit 7a85fd2e2a66f008e4555233b07ad89b82227c66: 51 tests, 0 failures, 0 errors.
- [x] Repository consistency checks validate required Phase 0 documents, the independent review packet, the finding traceability matrix, relative Markdown links and deny-by-default policy files.
- [x] Reference evaluators cover deny-by-default egress, no-spend authorization, reserved actions, exact 24-hour delivery, broker permit binding, replay/expiry, CAO holds, single-writer ownership, capacity queueing, change classes and evidence-based quality blockers.
- [ ] Independent architecture/security review by a reviewer other than the author, with findings and disposition recorded.

Runtime enforcement tests for actual provider, browser and tool bypass resistance are Phase 1/3/6 gates, not satisfied by pure reference tests.
