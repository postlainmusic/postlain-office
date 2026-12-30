# Acceptance Criteria

These criteria define what must be demonstrated before Office capabilities can be described as working.

## Phase 0: Architecture and contracts

- [ ] Product and system boundaries are approved.
- [ ] Hybrid Organization authority and escalation rules are approved.
- [ ] CAP has machine-readable schemas, versioning, and conformance tests.
- [ ] Agent, task, memory, and approval contracts are reviewed.
- [ ] Threat model, data classification, and retention policy are approved.
- [ ] Provider integration feasibility is documented without assumed capabilities.
- [ ] Deployment, rollback, and operational ownership are defined.

## Phase 1: Foundation

- [ ] Human identity and organization membership are enforced server-side.
- [ ] Agent identity is distinct from provider session identity.
- [ ] Durable data model and migrations are tested.
- [ ] API authorization and tenant isolation tests pass.
- [ ] Event idempotency, deduplication, and retry behavior are tested.
- [ ] Audit records are created for consequential actions.
- [ ] Backup and restore are demonstrated.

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
