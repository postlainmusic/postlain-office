# POSTLAIN Plugin ↔ POSTLAIN Office Capability Audit

**Audit date:** 2026-12-31  
**Status:** Evidence-backed baseline; not a production-readiness certification  
**Owner:** Human Owner / CEO  
**Repository:** `postlain-office`  
**Branch:** `main` only

## 1. Executive finding

POSTLAIN Plugin and POSTLAIN Office are complementary but currently separate systems.

- **POSTLAIN Plugin** is the ChatGPT-facing MCP integration. Its live connected surface exposes five stateless, read-only tools: capability disclosure, Harness review, workflow planning, evidence coverage review, and design-quality review.
- **POSTLAIN Plugin source contains additional reusable modules** for memory, research, orchestration, tool-execution policy, verification, repo intelligence, coding, debugging, evaluation, reliability, and self-improvement. These are not evidence of live MCP capabilities: the current `src/index.ts` registers only the five tools above.
- **POSTLAIN Office** has a substantial architecture/contract baseline and a Phase 1 Worker runtime foundation in source. Its latest main-branch CI run is green. However, the runtime is not deployed, has no provisioned production D1/Worker/secrets/domain, has no real external provider adapter, and is not formally accepted. Its current execution adapter is deterministic and local-only.
- **There is no verified live integration between Plugin and Office.** Plugin is not currently an Office agent adapter, does not send CAP messages to Office, does not read/write Office memory or task state, and cannot invoke the Office broker.

The correct classification is therefore: **Plugin = useful stateless governance assistant; Office = documented architecture plus locally tested runtime foundation; cross-system collaboration = not implemented.**

This audit does not authorize production deployment, provider access, new spending, or modifications to `postlain-plugin` or `postlain-mcp`.

## 2. Evidence baseline

| Evidence | Observed state |
|---|---|
| POSTLAIN Plugin repository | `postlainmusic/postlain-plugin`, default branch `main` |
| Plugin HEAD | `7b2d5f3c871ba053704835ab72428f7f4b70c0c8` |
| Plugin CI | Run #125, completed successfully for the above HEAD |
| Plugin live tool response | `postlain_capabilities` returned version `0.1.0`, status `foundation`, five implemented tools and six explicit non-capabilities |
| POSTLAIN Office repository | `postlainmusic/postlain-office`, default branch `main` |
| Office HEAD | `b7a5aac97ee3289babfabde13ec071685e962294` |
| Office CI | Contract Conformance run #45, completed successfully for the above HEAD |
| Office runtime docs | `runtime/README.md` labels Phase 1 source/local tests as foundation and explicitly says no production resources are provisioned or deployed |
| Provider register | `docs/architecture/PROVIDER_INTEGRATION_FEASIBILITY.md` says no provider adapter is production-qualified |

CI links:
- Plugin: https://github.com/postlainmusic/postlain-plugin/actions/runs/52924678634
- Office: https://github.com/postlainmusic/postlain-office/actions/runs/52857131271
- Plugin HEAD: https://github.com/postlainmusic/postlain-plugin/commit/7b2d5f3c871ba053704835ab72428f7f4b70c0c8
- Office HEAD: https://github.com/postlainmusic/postlain-office/commit/b7a5aac97ee3289babfabde13ec071685e962294

A green CI run proves only the checks included in that workflow passed. It does not prove deployment, provider integration, production isolation, or end-to-end collaboration.

## 3. Capability status vocabulary

- **LIVE**: exposed through the currently connected Plugin MCP tool registry and callable now.
- **SOURCE-ONLY**: implementation exists in Plugin source/tests but is not exposed as a live MCP tool.
- **OFFICE-LOCAL**: implemented in Office runtime source and exercised with local test infrastructure; not production deployed.
- **DESIGNED**: defined in Office architecture/contracts/schema but not implemented as a working system.
- **UNVERIFIED**: insufficient evidence to claim working behavior.
- **NOT IMPLEMENTED**: no backing system or live capability is present.

## 4. Live POSTLAIN Plugin capability map

| Live tool | What it actually does | Office value | Boundary |
|---|---|---|---|
| `postlain_capabilities` | Reports implemented features and limitations | Capability inventory input for an adapter registry | Self-disclosure is not conformance evidence |
| `postlain_harness_review` | Deterministic readiness review of objective, scope, exclusions, acceptance criteria, risk, actions and rollback | Can help prepare/inspect task briefs before Office admission | Does not authorize, create, persist or execute tasks |
| `postlain_workflow_plan` | Produces a seven-stage Input → Plan → Draft → Approval → Execution → Verification → Completion plan | Useful as a planning proposal for Office task creation | No durable task state, assignment, transition, approval or execution |
| `postlain_evidence_review` | Checks acceptance-criterion evidence coverage and metadata | Can prepare a review packet for Office QA/CAO | Does not authenticate sources or prove claims true |
| `postlain_design_quality_review` | Validates a submitted review record across ten design dimensions | Could become a specialist design-review service | Does not inspect the original artifact or authenticate evidence |

All five are **LIVE, stateless and read-only**. They are suitable as advisory/review functions, not as an execution adapter or durable Office workforce member.

## 5. Plugin source-only modules

The following code families exist in the Plugin repository, but are not registered as tools in the current MCP server entry point:

| Source family | Source evidence | Correct classification | Potential Office reuse |
|---|---|---|---|
| Memory/context | `src/core/memory.ts` and tests | SOURCE-ONLY; not durable Office memory | Concepts/algorithms may inform memory admission, conflict and retrieval logic |
| Research/citations | `src/core/research.ts` and tests | SOURCE-ONLY; no external research provider | Citation/freshness validation after Office research retrieval exists |
| Agent orchestration | `src/core/orchestration.ts` and tests | SOURCE-ONLY; no agent transport or live agent dispatch | Delegation planning and write-ownership/deadlock checks |
| Tool execution policy | `src/core/tool-execution.ts` and tests | SOURCE-ONLY; local policy helper, not an external executor | Advisory policy checks; Office server-side policy/broker remains authoritative |
| Workflow | `src/core/workflow.ts` and tests | SOURCE-ONLY helper in addition to live plan tool | Candidate workflow templates, not persistent state machine |
| Verification/evidence | `src/core/verification.ts`, `evidence.ts` | SOURCE-ONLY helper plus live evidence coverage tool | Review heuristics; Office must own independent verification records |
| Quality/design | `src/core/quality.ts` | SOURCE-ONLY implementation behind live design-review tool | Shared rubric candidate, with versioning and artifact-aware review needed |
| Repo intelligence/coding/debugging | `repo-intel.ts`, `coding.ts`, `debugging.ts` | SOURCE-ONLY | Specialist advisory logic; not GitHub execution or repository write access |
| Evaluation/benchmark/reliability/self-improvement | corresponding `src/core/*.ts` files and tests | SOURCE-ONLY | Candidate evaluation and agent performance methods |

**Important:** source presence and unit tests do not make a capability available to ChatGPT or Office. The current `src/index.ts` tool registration is the authority for the live MCP surface. Keep these modules in the Plugin repository unless a separately reviewed, versioned shared-library or adapter contract is established. Do not copy code into Office merely because it exists.

## 6. Office capability map and integration fit

| Office capability / requirement | Office evidence today | Plugin contribution | Current status |
|---|---|---|---|
| Shared task lifecycle | Task contract and schemas; no durable task API/UI shown in Phase 1 runtime | Workflow planning only | DESIGNED |
| Agent identity and registry | Agent contract/schema; no production identity/registry workflow | Capability disclosure could seed declared capabilities | DESIGNED |
| CAP message exchange | CAP v1 decision and envelope schema | No CAP client/adapter in live Plugin | DESIGNED |
| Provider adapter lifecycle | Feasibility register and Agent Contract | Plugin could be a session-based adapter only after real transport/auth proof | UNVERIFIED |
| Shared scoped memory | Memory contract/schema | Plugin memory source module is not a durable service | DESIGNED |
| Research intelligence | Office research requirements; no live provider adapter | Plugin research module validates supplied sources only | SOURCE-ONLY |
| Harness governance | Office policy/contracts; runtime policy source | Live Plugin Harness review can advise; it cannot enforce Office permissions | PARTIAL: advisory LIVE, enforcement OFFICE-LOCAL |
| Approval workflow | Approval contract/schema; no authenticated admin/approval workflow in runtime | No live approval tool | DESIGNED |
| Policy decision point | Worker policy/egr ess source and tests | Plugin does not call it | OFFICE-LOCAL |
| Execution broker | Permit issuance/consumption source and tests | Plugin has no broker adapter and cannot execute through Office | OFFICE-LOCAL with local adapter only |
| Egress/data-loss controls | Policy source checks stored artifact metadata, destinations, purposes, minimization review and grants | Plugin has no Office egress integration | OFFICE-LOCAL |
| CAO findings/holds | CAO source endpoints and local tests | Plugin evidence/design reviews can supply advisory review packets, not CAO authority | OFFICE-LOCAL |
| Independent verification | Verification records and CAO hold-release path in source | Plugin evidence coverage is not independent verification | OFFICE-LOCAL |
| UI/workspace | Product vision and acceptance criteria only | No live UI integration | DESIGNED |
| Observability/portfolio scheduling | Contracts and architecture only | Source orchestration helper may inform planning | DESIGNED |
| Production operations | No deployed Office resources evidenced | No deployment capability through Plugin | NOT IMPLEMENTED |

Note: Office Phase 1 is more than documentation: Worker handlers, policy composition, HMAC bearer verification, revocation lookup, D1 migrations, broker permits, idempotency, execution receipts, CAO holds and verification records exist in source and local tests. But the adapter used by the Worker is `createLocalTestAdapter`, explicitly described as making no network calls and incurring zero spend. Therefore the broker boundary is locally exercised, not a real provider/GitHub/Cloudflare executor.

## 7. Security and authority alignment

The two systems should not share authority by copying booleans or trusting model output.

1. Plugin may propose a plan, capability description, evidence review or design review.
2. Office must authenticate the sender and map it to a registered agent/provider session.
3. Office validates CAP envelope, organization/project/task scope, expiry, replay and idempotency.
4. Office policy independently evaluates the requested action and any data egress.
5. The broker alone may execute a consequential action using narrowly scoped credentials and a consumed permit.
6. CAO/QA independently verifies results and may hold/quarantine work under its separate authority.
7. Owner-reserved actions, spend, restricted disclosure and irreversible high-impact operations remain gated by explicit Owner authorization.

A Plugin Harness result is advisory. It must never be accepted as an Office approval, policy decision, provider identity proof, execution receipt or CAO verification.

The Office operating policy also prohibits silent paid fallback, credential/session scraping, unsupported subscription reuse, and unapproved external data disclosure. Any Plugin-to-Office adapter must preserve these boundaries.

## 8. Main gaps preventing real collaboration

### P0: establish a safe, real adapter boundary
- Define Plugin adapter identity, organization membership, session mode, supported capability declaration, expiry and revocation.
- Implement a CAP v1 client/transport in a supported Plugin runtime. Bind sender, audience, message ID, payload digest, organization, expiry and replay protection.
- Add Office-side authenticated registration and adapter conformance evidence.
- Prove a real request/response and task handoff with correlation preserved. Do not represent a connected ChatGPT conversation as a continuously running agent.

### P0: finish Office identity and control-plane administration
- Implement authenticated identity/token issuance, key rotation and revocation lifecycle. The current HMAC token is a bootstrap service-token profile.
- Implement trusted administrative workflows for grants, approvals, write leases, destinations, minimization attestations and CAO holds.
- Complete atomic permit lifecycle against real D1/Workers and adversarial concurrency tests.
- Prove the broker cannot be bypassed and that credentials are scoped to the exact executor/action.

### P1: durable work and memory
- Implement durable task state, legal transitions, task assignment, acknowledgements, cancellation, retry, checkpoint and recovery.
- Implement memory admission/retrieval with all five scopes, provenance, freshness, conflict, deletion propagation and access checks.
- Do not use chat transcripts as implicit shared memory.

### P1: real provider and tool adapters
- Qualify ChatGPT/Plugin, Antigravity/POSTLAIN MCP and any other provider independently.
- Verify provider-supported auth, runtime mode, quotas, cancellation, callback authenticity, terms and no-cost behavior.
- Start with one narrow, demonstrable adapter; do not claim universal provider compatibility.
- No provider is production-qualified by the current research register.

### P1: independent assurance and production operations
- Complete independent adversarial/security review and resolve or formally accept findings.
- Demonstrate audit integrity, backup/restore, deletion, incident response, monitoring, rate limits and rollback.
- Validate real CAO separation of duties and hold/release authority against deployed state.
- Keep production deployment blocked until Owner-approved gates pass.

### P2: workspace and organization intelligence
- Build Office UI on real backend state only.
- Add Director/Project Manager orchestration, scheduling, portfolio capacity, performance evaluation and peer consultation after the underlying task/agent contracts are operational.
- Connect Plugin's source-only evaluation/research/orchestration helpers only through reviewed contracts, not direct shared database access.

## 9. Recommended integration sequence

| Sequence | Deliverable | Exit evidence |
|---|---|---|
| 0 | Freeze this capability baseline and align documentation | Owner-reviewed capability map; no inflated claims |
| 1 | Plugin ↔ Office adapter contract | Versioned CAP mapping, identity/session model, scopes, lifecycle and error semantics |
| 2 | Office identity/admin control workflows | Authenticated issuance, revocation, grants, approvals and write leases; negative tests |
| 3 | One real Plugin session adapter | Authenticated CAP handshake, capability evidence, request/response and revocation proof |
| 4 | First real cross-agent task handoff | Two independently authenticated agents exchange messages, assign/accept/decline and return an artifact reference |
| 5 | Durable task and scoped memory | Restart/retry/replay tests, provenance and deletion tests |
| 6 | Real broker executor | Exact action/parameter binding, scoped credential, idempotency, audit, failure reconciliation and independent verification |
| 7 | Broader provider workforce and UI | Each adapter separately qualified; UI reflects actual availability and state |

This sequence deliberately prioritizes one real, safe end-to-end collaboration over a large simulated organization.

## 10. Documentation and claim corrections

- Keep Plugin's live capability disclosure limited to the five registered tools until more tools are actually registered and verified.
- Keep source-only modules labelled as internal helpers, not exposed Plugin features.
- Plugin README says the repository's initial foundation is not yet deployed/connected; the live connected tool response proves that a Plugin tool endpoint is reachable in this ChatGPT session, but does not by itself prove the current GitHub HEAD is the deployed artifact or that the full OAuth lifecycle is production-ready. Reconcile this deployment provenance in a future release record.
- Office runtime README and Phase 1 decision correctly distinguish local source/test implementation from production deployment. Preserve that distinction.
- The Phase 1 decision lists seven remaining acceptance gates. Do not mark Phase 1 formally accepted until independent review and runtime/operational evidence are complete.
- Office acceptance criteria still leave formal Phase 0 independent architecture/security review open.

## 11. Non-goals and prohibited shortcuts

- Do not modify Plugin or MCP while writing this Office audit.
- Do not treat the Plugin as an always-on agent or assume access to ChatGPT account internals, conversation history or subscription quota.
- Do not scrape provider cookies, sessions or browser profiles.
- Do not use consumer subscriptions as API entitlements without provider-supported authorization and proof.
- Do not create fake agent presence, simulated messages, synthetic metrics or demo-only success paths labelled production.
- Do not let Plugin review results grant Office permissions.
- Do not provision or deploy Cloudflare resources, enable paid services, or create spend without the required Owner authorization.

## 12. Sources inspected

### POSTLAIN Plugin
- `README.md`
- `docs/TOOL_CATALOG.md`
- `docs/ARCHITECTURE.md`
- `src/index.ts`
- `src/core/memory.ts`
- `src/core/research.ts`
- `src/core/orchestration.ts`
- `src/core/tool-execution.ts`
- `src/core/workflow.ts`
- `src/core/verification.ts`
- `src/core/quality.ts`
- CI run #125 and main commit listed in Section 2.

### POSTLAIN Office
- `docs/POSTLAIN_OFFICE_CONTEXT.md`
- `docs/vision/PRODUCT_VISION.md`
- `docs/architecture/SYSTEM_ARCHITECTURE.md`
- `docs/architecture/PROVIDER_INTEGRATION_FEASIBILITY.md`
- `docs/architecture/THREAT_MODEL.md`
- `docs/contracts/AGENT_CONTRACT.md`
- `docs/contracts/MEMORY_CONTRACT.md`
- `docs/decisions/2026-12-31-cap-v1-protocol-decisions.md`
- `docs/decisions/2026-12-31-phase-1-runtime-foundation.md`
- `docs/quality/ACCEPTANCE_CRITERIA.md`
- `runtime/README.md`
- `runtime/src/worker.mjs`
- `runtime/src/broker.mjs`
- `runtime/src/adapter.mjs`
- CI run #45 and main commit listed in Section 2.

**Audit limitation:** this is a repository/source/CI and live-tool-surface audit. It is not a penetration test, independent security review, production deployment verification, or provider conformance certification.
