# System Architecture

## 1. Architectural goals

Office must coordinate heterogeneous agents without coupling its core to one model provider. It must preserve durable task state, support both synchronous and asynchronous work, enforce governance at execution boundaries, and make collaboration observable.

## 2. Logical layers

### 2.1 Human Interface
Office Web, organization control center, project rooms, task board, agent directory, review and approval surfaces.

### 2.2 Agent Access Gateway
Provider-specific adapters normalize identity, sessions, messages, capabilities, context references, task requests, results, and execution status into the Common Agent Protocol.

Initial adapter ownership:
- ChatGPT adapter: POSTLAIN Plugin.
- Gemini adapter: POSTLAIN MCP.
- Antigravity: feasibility and supported integration mechanism must be researched before adapter design.
- External agents: later adapters conforming to the common protocol.

### 2.3 Organization and Orchestration
Organization directory, AI Director, Project Managers, optional Specialist Leads, agent registry, assignment engine, scheduler, dependency management, and escalation.

### 2.4 Collaboration Fabric
Direct messages, project channels, task threads, specialist consultation, review discussions, meetings, handoffs, and event distribution.

### 2.5 Intelligence Services
Research workflows, reasoning support, context assembly, memory retrieval, synthesis, independent critique, and evaluation. These services assist agents; they do not bypass policy or replace evidence.

### 2.6 Governance and Harness
Identity, authorization, policy evaluation, scope enforcement, approvals, audit, quotas, execution constraints, verification gates, and recovery controls. These are cross-cutting and must be enforced server-side.

### 2.7 Execution and Artifacts
Approved integrations with GitHub, Cloudflare, files, APIs, and other external systems. Artifacts are versioned or referenced with provenance and access controls.

### 2.8 Infrastructure
Proposed Cloudflare Workers, Durable Objects, D1, R2, Queues, and Workflows. Exact service allocation must be validated against workload, limits, failure modes, and current platform capabilities before implementation.

## 2A. Mandatory policy and execution pathway

The Governance and Harness layer must expose a deterministic Policy Decision Point and a separately controlled Execution Broker. All consequential actions use this path:

`proposal → normalized action request → policy decision → required approval → broker revalidation → scoped execution → independent verification → audit/evidence`

The Policy Decision Point evaluates authenticated principal, organization/project/task scope, data classification and egress recipient/purpose, risk, resource and spend implications, permissions, policy version, preconditions, and approval state. The broker is the only component permitted to perform consequential external actions. It revalidates the decision and approval immediately before execution and uses scoped credentials, allowlists, idempotency, timeouts, rate limits, cancellation, and rollback/compensation where supported.

A model's reasoning, peer consensus, manager message, task assignment, or provider-side tool permission is not an authorization decision. Missing or stale policy, unknown classification, absent approval, uncertain spend, or unavailable verification must fail closed. No adapter may create a direct execution bypass.

## 2B. Independent Control & Assurance Office

CAO is a logically and operationally independent assurance function reporting directly to the Human Owner for assurance matters. It is separate from Director and delivery ownership. CAO consumes audit events, policy decisions, resource usage, task transitions, artifact provenance, and verification evidence. It can request explanation/re-verification, flag or quarantine suspect results, and invoke a narrow emergency stop for unsafe or unauthorized execution.

CAO cannot silently edit delivery artifacts, approve its own remediation, change Owner policy, or have findings suppressed by delivery leadership. Findings and stop/quarantine events must be append-oriented, attributable, and reviewable by the Owner. The implementation must enforce separation of duties, not merely show a separate CAO role in the UI.

## 3. Runtime patterns

Office must support:

- **Live agent:** a provider/runtime can receive work and respond while connected.
- **Session agent:** work is delivered to a user-visible or provider-managed session; availability may be intermittent.
- **Asynchronous agent:** work is accepted and completed later through callbacks, polling, or queued events where supported.

Availability is a runtime fact with freshness, not a permanent boolean. Scheduling must account for provider limits, session expiry, quotas, and user presence requirements.

## 4. Main workflow

1. Human or authorized role submits an objective.
2. Office creates a task with scope, constraints, dependencies, and acceptance criteria.
3. Orchestration selects an eligible agent based on verified capabilities, permissions, availability, cost, and performance.
4. Agent receives a bounded task package and permitted context references.
5. Agent may ask questions, consult peers, or submit a proposal.
6. Any privileged execution is separately authorized by policy and, where required, human approval.
7. Agent returns a result and artifact references.
8. Reviewer or independent verifier checks the result.
9. Office records acceptance, rejection, revision, or escalation.
10. Memory candidates are distilled and stored only under the Memory Contract.

## 5. Collaboration flow and command flow

Two flows operate simultaneously:

- **Command flow:** objective, assignment, dependency, approval, execution, verification, completion.
- **Collaboration flow:** questions, peer consultation, objections, review, negotiation, knowledge exchange.

Collaboration may inform a decision but cannot silently change task scope or grant execution permission.

## 6. Proposed Cloudflare mapping

| Capability | Candidate service | Notes |
|---|---|---|
| Web/API | Workers + Static Assets | Stateless request handling and UI delivery |
| Realtime room coordination | Durable Objects | Per-room or per-session coordination |
| Durable relational state | D1 | Organization, tasks, policies, references |
| Binary artifacts | R2 | Files and large artifact payloads |
| Async event buffering | Queues | Retryable background event processing |
| Durable multi-step jobs | Workflows | Long-running orchestration with explicit state |

This is a candidate mapping, not authorization to create resources. Verify current service limits, consistency semantics, regional behavior, pricing, and failure recovery before committing to it. D1 is not a realtime message bus. Durable Objects are not a replacement for a durable relational system.

## 7. Source-of-truth boundaries

- GitHub: source code, schema definitions, reviewed engineering documents, and commit history.
- Office database: workflow state, organization data, messages/events, approvals, evaluation records, and artifact metadata.
- R2 or approved object storage: binary artifacts where appropriate.
- External providers: provider-owned session and model execution state.
- Office must store references and provenance for external artifacts rather than silently creating divergent copies.

## 8. Reliability requirements

- Idempotency keys for retried commands.
- Explicit state machines and legal transitions.
- Bounded retries with dead-letter or operator-review paths.
- Event ordering rules and deduplication.
- Timeouts and cancellation.
- Replay protection for inbound provider events.
- Recovery procedures for partially completed workflows.
- No silent success when a downstream provider has not confirmed an action.

## 9. Implementation validations still required

- Exact authentication and organization tenancy model.
- Provider callback and session lifecycle per adapter.
- Runtime-specific realtime transport and room partitioning.
- Numeric retention periods after legal/privacy review and Owner approval.
- Runtime encryption configuration and cryptographic key lifecycle.
- Cloudflare service limits and cost envelope.
- Artifact size, storage, and lifecycle rules.
- Agent identity proof and provider event verification.
- Actual environment provisioning and rehearsed release/rollback procedures.


## 10. Cross-cutting governance contracts

- Change lifecycle and delegated approval classes: `docs/contracts/CHANGE_GOVERNANCE_CONTRACT.md`.
- Portfolio scheduling, resource allocation, single-writer ownership and starvation prevention: `docs/contracts/PORTFOLIO_SCHEDULING_CONTRACT.md`.
- Evidence-based completion, performance management and CAO finding controls: `docs/contracts/QUALITY_ASSURANCE_CONTRACT.md`.
- Threat scenarios and runtime control gates: `docs/architecture/THREAT_MODEL.md`.
- Environment separation, deployment, rollback, operational ownership and provider qualification: `docs/architecture/DEPLOYMENT_OPERATIONS_MODEL.md`.
- CAP delivery, identity, replay, ordering, pagination and cancellation semantics: `docs/decisions/2026-12-31-cap-v1-protocol-decisions.md`.


## 11. Provider qualification

Provider integration feasibility, current known limitations and the mandatory adapter qualification evidence are recorded in `docs/architecture/PROVIDER_INTEGRATION_FEASIBILITY.md`. No provider is production-qualified by research alone.
