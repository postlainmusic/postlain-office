# Provider Integration Feasibility Register

**Assessment date:** 2026-12-31  
**Status:** Research baseline only. No provider adapter is production-qualified.

## Adapter categories
- Official API adapter.
- Provider-supported account/session integration.
- CLI or IDE agent runtime adapter.
- MCP adapter.
- Local model/runtime adapter.

An adapter must never use cookie/session scraping, credential sharing, browser-profile theft, unsupported account impersonation, or policy evasion. A consumer subscription is not automatically an API entitlement. Every outbound prompt/tool call is subject to Office egress policy. Billable fallback is denied unless explicitly authorized by the Owner.

## Provider register

| Provider / path | Current evidence | Feasibility status | Required next proof |
|---|---|---|---|
| OpenAI / ChatGPT | ChatGPT and API billing are separate. Some participating apps may support user-authorized use of included plan allowance, subject to eligibility and app support. | Conditional; no Office entitlement assumed. | Verify supported app integration, eligibility, scopes, user consent, quota/limits, data handling and no-cost behavior. |
| Google / Gemini | Existing POSTLAIN MCP is a separate integration. Consumer Gemini CLI/Code Assist individual path was retired in favor of Antigravity per the dated research record. | Existing MCP remains separate; new Office adapter unqualified. | Verify current Antigravity external integration surface, supported auth, lifecycle, hooks/tools, limits, terms and callback authenticity. |
| Anthropic / Claude | Claude API usage/auth is distinct from Claude Pro subscription. | Unqualified for subscription-backed use. | Verify official supported auth/automation path, plan entitlements, quotas, terms and cost. |
| Other providers | No provider-specific assumptions. | Unqualified. | Complete same qualification checklist before design commitment. |

## Mandatory qualification evidence
1. Official current documentation and terms for the exact integration path.
2. Authentication, identity binding, scopes, token lifecycle, revocation and recovery.
3. Exact provider-side runtime mode: live, session, asynchronous, polling or callback.
4. Callback authenticity, replay defense, idempotency, timeout and cancellation behavior.
5. Verified capabilities and constraints: tools, context, payload, files, rate limits and quotas.
6. Quota visibility, reset behavior, subscription entitlement and potential-charge paths.
7. Data processing terms, retention, regional handling and external disclosure classification.
8. Provider failure modes, service limits, operational owner and support path.
9. Reproducible proof-of-capability tests and CAP conformance results.
10. Explicit evidence that no hidden paid fallback or unauthorized credential reuse occurs.

## Routing rule
The router selects only among qualified, currently available capabilities. A provider's model name or marketing feature is not capability evidence. Expired or unavailable evidence removes the capability from scheduling. If no qualified no-cost provider is available, queue, reassign, simplify or report a blocker. Never silently select a billable route.

## Evidence references
The initial research and source links are recorded in [Operating Policy Decision Record, Provider Integration Policy](../decisions/2026-12-31-operating-policy.md#10-provider-integration-policy). Provider qualification must be refreshed at implementation time because plans, quotas, product support and terms change.
