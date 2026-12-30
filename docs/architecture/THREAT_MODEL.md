# POSTLAIN Office Threat Model

**Status:** Phase 0 design baseline. Mitigations require runtime implementation and testing before production.

## Assets and trust boundaries
Assets: Owner authority/identity; organization, project and task data; user-private memory; provider credentials/sessions; GitHub and Cloudflare resources; source/artifacts; policies and approvals; audit/evidence; quota state; agent registry and routing.
Boundaries: Owner/browser to Office; Office to adapters; adapters to providers; Office to tools/websites/GitHub/Cloudflare; project/org scopes to user memory; delivery to CAO; CI/build to deployment/secrets. Every crossing is authenticated, authorized, scoped, classified and audited. External content is untrusted data, never authority.

## Threat scenarios and controls
| Threat | Required control | Evidence / later gate |
|---|---|---|
| Prompt injection in web/file/tool output | Treat as data; isolate instructions; tool allowlists; re-check policy | Negative fixtures; sandbox/broker tests in Phase 1 |
| Spoofed provider callback/agent | Provider identity binding, signature/authentication, replay/expiry checks | CAP contract; provider-specific qualification |
| Cross-project/user-memory leakage | Retrieval-time authorization; non-inheriting scopes; classification inheritance | Memory contract/schema; runtime isolation |
| Confused deputy/privilege escalation | Bind principal, task, scope, action and resource | Broker contract; adversarial runtime tests |
| Direct adapter/browser/tool bypass | Consequential side effects only through broker; deny direct credentials | Architecture invariant; network/credential isolation |
| Approval tampering/replay | Exact request digest, expiry, revocation, single-use permit | Reference tests; atomic runtime tests |
| Egress exfiltration | Destination/purpose/classification/minimization allowlist; fail closed | Egress policy tests; outbound gateway tests |
| Credential exposure | Secret manager, scoped short-lived credentials, no model/log/repo exposure | Secret scanning and runtime tests |
| Audit tampering/deletion | Append-oriented events, hash linkage, restricted writer, independent backup | Audit schema; storage integrity test |
| CAO suppression/retaliation | Independent reporting, append-only findings, scoped holds, Owner escalation | CAO charter; independent review/runtime tests |
| Supply-chain compromise | Pinned dependencies, provenance, license/maintainer review, least-privilege CI | CI and artifact provenance gate |
| Runaway loops/DoS | Bounded turns/timeouts/quotas, circuit breakers, dead-letter handling | Runtime load/failure tests |
| SSRF/unsafe files | URL allowlists, DNS/IP validation, size/type limits, sandbox parsing | Runtime security tests |
| Resource abuse/paid fallback | Separate entitlement/quota/spend; deny unknown/billable routes | Policy tests; broker integration |
| Memory poisoning/false completion | Provenance, evidence, verification, lifecycle and CAO review | Memory/quality contracts; runtime tests |

## Risk acceptance
No critical/high residual risk is implicitly accepted. Record accountable risk owner, evidence, compensating controls, expiry/review date and Owner authorization. If a provider cannot meet a required control, restrict or exclude the integration.

## Phase boundary
Phase 0 defines threats and control ownership. It does not claim mitigations are deployed. Runtime, integration, penetration, load, restore and incident exercises remain later release gates.
