# Policy Decision Contract

## Purpose

This contract defines the normalized request and decision boundary between agents, the Policy Decision Point (PDP), and the Execution Broker. It is an interface contract, not an authorization implementation.

## Normalized action request

Every consequential action request must contain:
- Unique request and correlation IDs.
- Authenticated principal and organization/project/task scope.
- Exact action name and resource identifier.
- Complete material parameters and intended effect.
- Risk classification.
- Data classification and destination when the action transmits data.
- Idempotency key and required preconditions.
- Evidence and artifact references.
- Requested credential/tool scope.
- Reversibility and recovery plan.

Missing or ambiguous material parameters make the request invalid. An agent message or task assignment is never a substitute for this record.

## Policy decision

The PDP returns the versioned `schemas/v1/policy-decision.schema.json` record with `allow`, `deny`, or `require_approval`; stable reason codes; policy version and evaluation timestamp; principal, action, resource, scope and correlation; plus optional approval reference, conditions and expiry.

The decision is bound to the exact normalized request. Changing the target, action, scope, or material parameters invalidates the prior decision.

## Mandatory enforcement

1. Agent submits a normalized request.
2. PDP evaluates identity, scope, resource, action, risk, data classification, quota/spend, policy version, and current approval state.
3. Required approval is obtained through the Approval Contract.
4. Execution Broker independently revalidates the decision, approval, credentials, preconditions, revocation and idempotency.
5. Broker executes only the scoped action.
6. Independent verification checks the actual outcome and side effects.
7. Audit evidence links request, decision, approval, execution and verification.

No agent, provider adapter, browser, or tool may directly execute a consequential action outside this path.

## Deny by default

Deny when policy is unavailable or stale, action/resource is unknown, scope is missing, approval is missing/revoked/expired, credential is invalid, preconditions fail, or the action would cross a reserved Owner boundary. Do not silently retry through another provider, credential, API, or paid route.

## Financial invariant

New spend, paid API usage, add-ons, overages, or billable fallback require explicit Owner authorization bound to provider/product, purpose, ceiling, and validity. Available quota, subscription access, task budget, or 24-hour silence is not authorization to spend.

## Egress

All provider prompts, file uploads, browser submissions, webhooks and external tool calls are egress. Evaluate them against `policies/v1/egress-matrix.json`. Unknown classification, recipient, purpose, or policy is denied. Restricted data is not sent to model prompts, ordinary logs, or general-purpose external tools.

## Independence and audit

The CAO may inspect decision inputs, outputs, evidence, policy version, and broker execution records. It cannot alter delivery artifacts or approve its own remediation. Policy changes require versioning, review, conformance tests, and an auditable effective time.
