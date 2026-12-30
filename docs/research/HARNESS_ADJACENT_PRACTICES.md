# Research: Practices Beyond the Agent Harness

**Research date:** 2026-12-31  
**Purpose:** Identify mature engineering and organizational control systems that can strengthen POSTLAIN Office beyond prompt rules and a conventional agent harness.

## Executive conclusion

A harness is necessary but insufficient. POSTLAIN Office should be designed as a governed operating system for work, combining agent runtime controls with established disciplines from workflow engineering, security engineering, software delivery, SRE, quality management, and organizational governance.

The most useful pattern is a layered control system:

1. **Agent Harness:** context, tools, skills, lifecycle hooks, bounded loops.
2. **Workflow / Durable Execution:** explicit state machines, retries, checkpoints, replay, cancellation, recovery.
3. **Policy Control Plane:** deterministic authorization, data-egress rules, risk classification, approval requirements.
4. **Execution Broker:** the only route for consequential tool actions, using scoped credentials and constrained environments.
5. **Independent Assurance:** separate quality, security, compliance, and resource-efficiency review.
6. **Observability and Audit:** traces, event history, provenance, cost/resource accounting, incident records.
7. **Evaluation and Continuous Improvement:** executable acceptance tests, regression suites, benchmark tasks, root-cause analysis, controlled experiments.
8. **Organizational Operating System:** ownership, decision rights, change management, portfolio management, performance management, and escalation.

This is a proposed POSTLAIN architecture, not a claim that any external framework alone solves all these concerns.

## 1. Agent harness taxonomy

The 2026 survey *Agent Harness Engineering: A Survey* proposes the ETCLOVG taxonomy:
- Execution environment
- Tool interface
- Context management
- Lifecycle / orchestration
- Observability
- Verification
- Governance

It treats observability and governance as distinct architectural concerns rather than assuming they are automatically covered by the harness. The survey maps 170+ open-source projects and discusses the cost-quality-speed and capability-control tradeoffs.

Source: https://openreview.net/pdf/f358711a95aaaf61fdeffd4ef3fc60fba9b8da57.pdf

**POSTLAIN implication:** Make these seven concerns explicit modules with measurable acceptance tests. Do not reduce the product to a large system prompt or AGENTS.md file.

## 2. Policy-as-code and execution brokerage

The Agent Harness Engineering Control Plane repository describes a separation between:
- a reasoning/review stage that packages an intended action;
- a deterministic Policy Broker that decides whether it is permitted, what evidence is required, and which execution path is allowed;
- an Execution Broker that alone performs real actions using scoped credentials, pre-checks, audit logging, limits, and rollback hooks.

It explicitly argues that model judgment should not be the final authorization mechanism.

Source: https://github.com/agent-harness-engineering/harness-engineering/blob/main/docs/agentic-execution-control-plane.md

**POSTLAIN implication:** Implement a Policy Decision Point and a separate Policy Enforcement Point. Agents propose actions; deterministic policy code authorizes or denies; a broker executes approved actions. A Director's organizational authority must not bypass this path. The independent Control & Assurance Office can inspect and halt unsafe activity, but cannot silently rewrite policy or self-approve a fix.

Potential technologies to evaluate:
- Open Policy Agent (OPA) / Rego: https://github.com/open-policy-agent/opa
- Cedar policy language: https://github.com/cedar-policy/cedar

Selection must consider Workers compatibility, policy complexity, operational cost, and maintenance. Do not add both without a clear need.

## 3. Durable workflow orchestration

Agent runtimes typically manage the model's inner loop. Production organizations also need an outer workflow lifecycle: intake, plan, assignment, execution, validation, retry, escalation, approval, publication, and recovery.

A practical engineering analysis distinguishes agent runtimes from workflow runtimes and recommends explicit state, structured outputs, deterministic gates, bounded tool menus, and evidence traces.

Source: https://gozhiyuan.github.io/large-language-model/agents/harness-engineering/2026/05/25/harness-engineering-03.html

Candidate systems:
- LangGraph: https://github.com/langchain-ai/langgraph
- Temporal: https://github.com/temporalio/temporal
- Conductor: https://github.com/conductor-oss/conductor
- Dapr Agents: https://github.com/dapr/dapr-agents

Conductor describes durable execution with persisted step state, retries, backoff, timeouts, compensation, versioned workflows, and replay/inspection. Dapr Agents describes durable agent workflows and observability, but its stated deployment environment is Kubernetes.

Sources:
- https://github.com/conductor-oss/conductor
- https://github.com/dapr/dapr-agents

**POSTLAIN implication:** Treat durable execution as a required capability, not necessarily a requirement to deploy a heavyweight workflow product. Compare these systems against the intended Cloudflare-first, zero-new-spend constraint. A small explicit state machine plus Cloudflare-native primitives may be more appropriate initially, provided crash recovery, idempotency, retry, and audit semantics are proven.

## 4. Open workflow interoperability

OpenWOP describes a wire-level protocol for suspendable and replayable multi-agent workflows, including durable suspend/resume, replay/fork, versioning, event streaming, human interrupts, idempotency, identity, and secret separation.

Source: https://github.com/openwop/openwop

**POSTLAIN implication:** Study its protocol design for ideas and possible interoperability. Do not adopt a new protocol solely because it is new. Compare its guarantees, implementation maturity, licensing, ecosystem support, and overlap with CAP before deciding.

## 5. Observability, evaluation, and harness evolution

A harness should be measured as a system, not judged by how sophisticated its prompts look.

Research on observability-driven harness evolution proposes:
- component observability: know which harness components changed;
- experience observability: retain useful, searchable evidence from agent trajectories;
- decision observability: state what an edit is expected to improve and verify the outcome afterward.

Source: https://arxiv.org/abs/2604.25850

The survey also identifies evaluation and verification as first-class harness layers.

**POSTLAIN implication:** Every material change to prompts, tools, skills, policies, models, context assembly, or workflow logic should have:
- a stated hypothesis;
- a baseline and representative test set;
- regression tests;
- quality, latency, resource, and failure measurements;
- a rollback path;
- a recorded before/after decision.

Do not allow agents to silently self-modify their own governing rules in production.

## 6. Independent assurance and corporate controls

A repository survey of governance and supervision systems concludes that mature systems often draw on non-agent infrastructure: policy engines, workflow systems, CI gates, and controlled-change repositories. It highlights execution engines, interoperability protocols, policy/control planes, and repository-native governance as distinct layers.

Source: https://github.com/oaknational/oak-open-curriculum-ecosystem/blob/main/.agent/research/agentic-engineering/governance-planes-and-supervision/repos-as-governance-planes.md

**POSTLAIN implication:** Build the Control & Assurance Office as an independent second line, with read access to evidence and narrowly scoped stop/quarantine powers. Delivery teams own the work; assurance independently checks it. Separate:
- delivery responsibility;
- policy authorization;
- execution;
- independent verification;
- final acceptance.

Adopt software delivery controls such as protected main branch, required checks, code ownership, signed/reviewed changes where feasible, artifact provenance, and rollback. Adopt SRE practices such as service-level objectives, error budgets, incident reviews, and blameless root-cause analysis. These are organizational patterns to adapt, not permission to add costly services.

## 7. Candidate ecosystem and adoption posture

The curated awesome-harness catalogue is useful for discovering tools and patterns across sandboxing, orchestration, context, and safety. It is a discovery index, not an endorsement.

Source: https://github.com/Turi-Labs/awesome-harness

Potential candidates for a focused proof-of-concept:
- **OPA or Cedar:** deterministic policy-as-code.
- **LangGraph:** graph-based agent/workflow runtime patterns.
- **Temporal or Conductor:** durable orchestration semantics.
- **OpenWOP:** suspend/resume and workflow interoperability protocol.
- **Agent Sandbox / OpenHands security patterns:** isolated execution and prompt-injection defenses.
- **OpenTelemetry-compatible tracing:** correlated traces across Office, adapters, workflows, and tools.
- **SWE-bench / Terminal-Bench / task-specific internal suites:** reproducible coding and tool-use evaluation.

Do not integrate all candidates. Select only what fills a demonstrated gap and passes the cost, security, licensing, portability, and operational-complexity review.

## 8. Recommended POSTLAIN control model

### A. Director / Delivery
Owns priorities, assignments, delivery plans, and resource allocation within Owner policy.

### B. Policy & Resource Control
Deterministic rules for access, data egress, spending, tool permissions, risk, quotas, and execution eligibility.

### C. Execution Broker
Performs approved external actions through scoped credentials, sandboxes, allowlists, preconditions, audit, and rollback.

### D. Control & Assurance Office
Independent from delivery. Detects rushed work, cosmetic patches, hidden defects, duplicate work, unjustified changes, resource waste, false completion, policy violations, and repeated failure. Can require evidence, quarantine suspect outputs, and stop unsafe execution under policy.

### E. Quality & Evaluation
Owns acceptance criteria, test suites, independent review, regression evaluation, score evidence, and root-cause tracking.

### F. Corporate Knowledge & Improvement
Maintains approved playbooks, decision records, lessons learned, skills, standards, and research findings with provenance and versioning.

### G. Portfolio & Resource Intelligence
Optimizes multi-project scheduling and tracks capacity, quota, cost, quality, rework, cycle time, and value delivered.

## 9. Non-negotiable anti-gaming rules

- No agent is rewarded solely for task count, speed, low token use, or green dashboards.
- Report first-pass success, rework, escaped defects, reopen rate, test coverage/quality, incident recurrence, and value delivered.
- A patch is not a root-cause fix unless the causal defect is identified and the fix prevents recurrence.
- Repeated failure triggers a root-cause review, not endless retries.
- Agents cannot author, execute, and independently approve the same high-risk change.
- Every task has a single accountable owner and every mutable resource has one active write owner.
- The Director cannot suppress assurance findings.
- Assurance cannot secretly alter delivery artifacts or approve its own remediation.
- Improvements are retained only when measured results beat the baseline without unacceptable regressions.
- A high aggregate score cannot hide a critical failure.

## 10. Adoption sequence

1. Define the Control & Assurance charter, independence, powers, and escalation path.
2. Implement deterministic authorization and the Execution Broker before broad tool access.
3. Add structured traces, audit events, resource accounting, and root-cause records.
4. Add executable specifications and a representative regression/evaluation suite.
5. Prove durable workflow recovery and idempotent external actions.
6. Benchmark policy engines and workflow runtimes against the Cloudflare-first deployment constraint.
7. Integrate only the components that produce measured improvement.

**Status:** Research and architecture recommendations. No third-party framework is approved for production integration by this document alone.
