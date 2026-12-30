# Acceptance Criteria

These criteria define what must be demonstrated before Office capabilities can be described as working.

## Phase 0: Architecture and contracts

- [ ] Product and system boundaries are approved.
- [ ] Hybrid Organization authority and escalation rules are approved.
- [ ] CAP, Agent, Task, Memory, Approval, Policy Decision, Egress Decision, Execution, and Audit Event have versioned machine-readable schemas; schema and conformance tests pass in a clean environment.
- [ ] Agent, task, memory, and approval contracts are reviewed.
- [ ] Threat model, data classification, and retention policy are approved.
- [ ] Provider integration feasibility is documented without assumed capabilities.
- [ ] Deployment, rollback, and operational ownership are defined.

## Phase 0: Approved operating invariants and governance conformance

- [ ] Director can prioritize projects and allocate only Owner-provided resources without asking for routine approval, while server-side policy blocks actions outside delegated authority.
- [ ] No-spend tests prove paid API, paid tier, add-on, usage-based service, automatic overage, and silent paid fallback are denied without an exact, valid Owner authorization.
- [ ] 24-hour delegation tests prove the clock starts only from verifiable delivery, expires exactly 24 hours later, and permits Director decisions only for eligible delegated items.
- [ ] Negative 24-hour tests prove silence never authorizes spending, prohibited/unapproved egress, legal commitments, irreversible high-impact changes, or changes to Owner authority/security policy.
- [ ] External egress tests cover provider prompts, context attachments, file uploads, browser submissions, webhooks, and external tools; unknown classification, destination, purpose, or policy availability is denied.
- [ ] Data-classification tests prove derived payloads cannot downgrade classification and Restricted data cannot enter model context or ordinary logs.
- [ ] User Memory isolation tests prove project membership does not grant access and no private memory is included without explicit authorization.
- [ ] CAO separation tests prove Director/delivery roles cannot suppress or rewrite findings, CAO cannot edit delivery artifacts or approve its own remediation, and quarantine/stop actions are scoped and audited.
- [ ] Quality-control tests detect unsupported completion claims, missing acceptance evidence, cosmetic-only remediation, repeated unresolved root causes, duplicated work, and unowned writes.
- [ ] Execution-path tests prove consequential actions cannot bypass policy decision and broker revalidation, and that stale/missing policy, approval, credentials, or preconditions cause denial.
- [ ] Portfolio tests prove allocation decisions are recorded, one active write owner is enforced per mutable resource, and capacity exhaustion queues/reprioritizes instead of overcommitting.
- [ ] Improvement-governance tests distinguish low-risk reversible changes from reserved-boundary changes and require baseline, hypothesis, evaluation, resource impact, result, and rollback evidence.
- [ ] Prompt injection, malicious tool output, context poisoning, audit tampering, privilege escalation, and provider credential exposure scenarios are covered by negative tests.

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


## Policy conformance automation

- [x] GitHub Actions workflow `.github/workflows/contract-conformance.yml` completed successfully on `main` for commit `c8401666c1366d92feb0787779a8a718b367c704` (16 tests, 0 failures).
- [ ] Egress tests deny unknown classifications, unknown destinations, restricted data, and any missing mandatory gate.
- [ ] Spend tests deny missing, incomplete, expired, or exceeded Owner authorization.
- [ ] Reserved action tests deny without explicit Owner authorization and require broker-side revalidation when authorization is present.
- [ ] Mutation tests enforce one write owner and a recovery plan.
- [ ] The 24-hour delegation test requires verifiable delivery evidence and an exact 24-hour deadline; Owner-reserved requests never become Director-delegated.
- [ ] Runtime integration tests independently prove that no provider adapter, agent, browser, or tool can bypass the Policy Decision Point and Execution Broker.
