# POSTLAIN Office

**The shared operating environment for human-governed AI collaboration.**

POSTLAIN Office is the central collaboration and orchestration platform for AI agents operating across different providers and runtimes. It gives agents a shared organizational structure, communication fabric, task context, governed execution pathways, and observable workspaces.

It is not a chatbot aggregator and it is not merely a model router.

## Product boundaries

- **POSTLAIN Office** owns the organization, shared contracts, task coordination, collaboration, memory scopes, governance, and workflow state.
- **POSTLAIN Plugin** is the ChatGPT-facing integration and adapter.
- **POSTLAIN MCP** is the Gemini-facing integration and adapter. It remains an independent system.
- **Antigravity integration** will be designed only after its actual supported integration and runtime capabilities have been verified.
- Other providers and external agents may be integrated through the common protocol.

Office must not assume that every provider supports persistent background agents. It must support both live agents and session-based agents, with capability-aware scheduling.

## Organizational model

POSTLAIN Office uses a **Hybrid Organization**:

1. The Human Owner retains ultimate authority and governance.
2. An AI Director coordinates organization-wide priorities and resources.
3. Project Managers coordinate project delivery.
4. Specialist Leads coordinate domain work when useful.
5. AI Agents collaborate directly, consult peers, challenge assumptions, and return evidence-backed work.

This is a coordination hierarchy, not a hierarchy of intelligence. A Director is not presumed to be more knowledgeable than a specialist. Agents may disagree and request evidence. No agent may grant itself permissions, approve its own gated work, or overrule the Human Owner.

## Core principles

- Human governance is final.
- Contracts precede implementation.
- Every consequential action is attributable, authorized, scoped, and traceable.
- Collaboration is real and structured, not simulated by UI.
- Shared memory is scoped, sourced, versioned, and access-controlled.
- Multi-agent agreement is not proof. Independent evidence and verification are required.
- Provider capabilities are discovered and evaluated, never assumed.
- No completion claim without acceptance evidence.
- Reliability, security, cost, and recovery are product requirements.

## Canonical long-lived context

Read [POSTLAIN Office Canonical Context](docs/POSTLAIN_OFFICE_CONTEXT.md) first for the consolidated product vision, Owner/Director authority, no-spend doctrine, independent Control & Assurance Office, confidentiality, 24-hour delegation, portfolio scheduling, provider boundaries, research conclusions, and engineering rules. The dated [Operating Policy Decision Record](docs/decisions/2026-12-31-operating-policy.md) and [Harness-Adjacent Research](docs/research/HARNESS_ADJACENT_PRACTICES.md) preserve the detailed decisions and source-backed research.

## Phase 0 audit

The Phase 0 design baseline received an independent **CONDITIONAL PASS**. Runtime controls were explicitly not certified by that review. See the [Phase 0 Architecture and Governance Audit](docs/audits/PHASE_0_ARCHITECTURE_GOVERNANCE_AUDIT.md), [Independent Review](docs/audits/PHASE_0_INDEPENDENT_REVIEW.md), and [Phase 0 Traceability Matrix](docs/audits/PHASE_0_TRACEABILITY_MATRIX.md).

## Governance

Read the [Control & Assurance Office Charter](docs/governance/CAO_CHARTER.md) for the independent assurance mandate, powers, limits, finding lifecycle, and implementation requirements.

## Architecture

Read [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md), [Organization Model](docs/architecture/ORGANIZATION_MODEL.md), [Common Agent Protocol](docs/architecture/COMMON_AGENT_PROTOCOL.md), [Data Architecture](docs/architecture/DATA_ARCHITECTURE.md), and [Security Model](docs/architecture/SECURITY_MODEL.md), [Threat Model](docs/architecture/THREAT_MODEL.md), and [Deployment & Operations Model](docs/architecture/DEPLOYMENT_OPERATIONS_MODEL.md).

Contracts are defined in [Agent Contract](docs/contracts/AGENT_CONTRACT.md), [Task Contract](docs/contracts/TASK_CONTRACT.md), [Memory Contract](docs/contracts/MEMORY_CONTRACT.md), [Approval Contract](docs/contracts/APPROVAL_CONTRACT.md), and [Policy Decision Contract](docs/contracts/POLICY_DECISION_CONTRACT.md), [Change Governance Contract](docs/contracts/CHANGE_GOVERNANCE_CONTRACT.md), [Portfolio Scheduling Contract](docs/contracts/PORTFOLIO_SCHEDULING_CONTRACT.md), and [Quality Assurance Contract](docs/contracts/QUALITY_ASSURANCE_CONTRACT.md). The [CAP v1.0 protocol decision](docs/decisions/2026-12-31-cap-v1-protocol-decisions.md), versioned [JSON Schema baseline](schemas/README.md), [action policy](policies/v1/action-policy.json), and [egress policy matrix](policies/v1/egress-matrix.json) are also part of the contract set.

## Delivery sequence

1. Architecture and contracts.
2. Foundation: identity, persistence, API, event infrastructure.
3. Office Web: workspace, project rooms, agent directory, task board.
4. First real provider integrations and agent-to-agent exchange.
5. Organization and orchestration.
6. Shared memory and context.
7. Harness, approval, audit, recovery.
8. Evaluation, reliability, security, and production hardening.

Implementation must not begin until the architecture and contracts have been reviewed and their acceptance criteria are testable.

## Repository rules

- The canonical working branch is `main`.
- Do not create feature branches.
- Do not modify POSTLAIN MCP or unrelated Cloudflare resources as part of Office work.
- Keep source code in GitHub. Office stores workflow state and references to artifacts, not unsynchronized duplicate source trees.
- Document assumptions and unresolved decisions explicitly.

## Current status

Phase 0 design/governance baseline: independent **CONDITIONAL PASS**. Phase 1 runtime foundation source and local tests are now present under `runtime/`; they are not deployed or production-qualified. No provider integration, Cloudflare resource, or agent-to-agent capability is claimed to exist.


Contract and policy conformance tests are automated in [GitHub Actions](.github/workflows/contract-conformance.yml), running on relevant changes to schemas, policies, tests, and dependency pins.


## Phase 1 runtime foundation

See [Phase 1 Runtime Foundation](docs/decisions/2026-12-31-phase-1-runtime-foundation.md) and the [runtime implementation notes](runtime/README.md). The current runtime foundation (`runtime/src/worker.mjs`) provides signed-principal verification, server-side action policy, composed egress checks, D1 migration baseline (`0001_foundation.sql`, `0002_phase1_completion.sql`), fail-closed audit writes, bound permit issuance and atomic execution (`POST /v1/broker/permits`, `POST /v1/broker/execute` via the deterministic local adapter), independent CAO finding/hold/release endpoints (`POST /v1/cao/findings`, `POST /v1/cao/holds`, `POST /v1/cao/holds/release`), and independent verification recording (`POST /v1/verify`). Google OIDC login, key rotation, asymmetric JWT signing, real external provider adapters, and production Cloudflare provisioning remain external/Owner-gated.

## Phase 0 supporting specifications

- [Provider Integration Feasibility Register](docs/architecture/PROVIDER_INTEGRATION_FEASIBILITY.md)
- [Data Retention and Deletion Policy](docs/governance/DATA_RETENTION_POLICY.md)
- [CAP v1.0 Protocol Decisions](docs/decisions/2026-12-31-cap-v1-protocol-decisions.md)
- [Threat Model](docs/architecture/THREAT_MODEL.md)
- [Deployment and Operations Model](docs/architecture/DEPLOYMENT_OPERATIONS_MODEL.md)


The independent review result is recorded in [Phase 0 Independent Review](docs/audits/PHASE_0_INDEPENDENT_REVIEW.md). Its conditional findings remain mandatory runtime acceptance gates.


The [Phase 0 Finding-to-Evidence Traceability Matrix](docs/audits/PHASE_0_TRACEABILITY_MATRIX.md) maps every original audit finding to its reconciled documents, tests and later runtime gates.
