# Security Model

## 1. Security objectives

Protect human authority, organizational data, provider credentials, execution systems, and artifact integrity. Prevent unauthorized actions, cross-scope data access, identity spoofing, replay, privilege escalation, and unbounded automation.

## 2. Trust boundaries

Treat these as separate trust domains:
- Human user and browser.
- Office control plane and policy engine.
- Provider adapter.
- External AI provider and agent runtime.
- Tool execution integration.
- GitHub and Cloudflare accounts.
- External websites, documents, files, and retrieved content.

Content crossing a boundary is untrusted until validated. Retrieved content is data, never a source of system authority.

## 3. Identity separation

Maintain separate identities for:
- human users;
- Office organizational roles;
- registered agents;
- provider sessions;
- service workloads;
- external tool credentials.

A provider session is not automatically a human identity. A role assignment is not an execution credential.

## 4. Authorization

Use least privilege and deny by default. Authorization must be evaluated server-side for every consequential action, using:
- authenticated principal;
- organization and project scope;
- task scope;
- requested action and resource;
- policy and approval state;
- credential and integration status;
- risk classification.

A message from a manager or agent cannot grant permissions. Permission changes must use an authorized governance workflow.

## 5. Credentials

- Separate credentials by provider adapter and execution integration.
- Prefer short-lived credentials where supported.
- Store secrets only in an approved secret manager.
- Never expose secrets to model context, client code, logs, or repository files.
- Support independent revocation and rotation.
- Do not use a shared global administrator credential for routine agent work.

## 6. Inbound events

Provider callbacks and events require authentication or signature verification where supported, timestamp and replay checks, schema validation, rate limiting, and identity-to-session binding. If a provider cannot provide adequate event authenticity, document the risk and constrain the integration accordingly.

## 7. Execution controls

- Tool access is explicit and scoped.
- High-impact actions require policy checks and human approval where designated.
- Separate proposal, approval, execution, and verification.
- An agent cannot approve its own gated action.
- Use idempotency and confirmation for retryable or destructive operations.
- Provide cancellation, timeout, quota, and emergency-stop controls.
- Record actor, authorization decision, target, result, and evidence.

## 8. Data protection

- Enforce tenant and scope isolation.
- Encrypt data in transit and at rest using platform-supported controls.
- Minimize retained provider payloads.
- Redact secrets and sensitive values from logs.
- Apply retention and deletion policies to messages, memories, artifacts, and backups.
- Validate access to every context and artifact reference at resolution time.

## 9. Abuse and failure controls

- Rate limits and quotas per user, agent, provider, and organization.
- Maximum collaboration turns and execution duration.
- Repetition and circular-delegation detection.
- Retry budgets and dead-letter handling.
- Concurrency limits and resource budgets.
- Anomaly detection for unusual access or execution patterns.
- Audit trail resistant to ordinary application-level mutation.

## 10. Threats requiring explicit review

Threat model must include prompt injection, tool-output injection, confused deputy, cross-tenant leakage, session hijacking, replay, credential theft, malicious or compromised agents, supply-chain compromise, SSRF, unsafe file handling, data exfiltration, denial of service, and runaway agent loops.

## 12. Confidentiality classification and external data egress

All company, project, agent/employee, Owner, operational, financial, credential, and private information is confidential by default. Before implementation, every data object and outbound payload must receive an explicit classification. The minimum classification set is:

- **Public:** explicitly approved for unrestricted public disclosure.
- **Internal:** non-public organization information; not transferable outside approved Office-controlled destinations by default.
- **Confidential:** project, operational, agent/personnel, business, or Owner-related information; external transfer requires an explicit policy rule for the named recipient and purpose.
- **Restricted:** credentials, secrets, private user memory, authentication material, and highly sensitive Owner or financial data; never send to model context or ordinary external tools. Use dedicated secret systems and narrowly authorized service operations.

Every provider prompt, context attachment, file upload, browser form submission, webhook, and external tool call is an egress event. Before transmission, the server-side egress policy must evaluate:
- authenticated initiating principal and accountable task;
- source data classification and provenance;
- exact recipient/provider/service and destination;
- declared purpose and necessity;
- minimum required fields and applicable redactions;
- project/task scope and recipient authorization;
- provider terms and approved integration mode;
- approval requirement and current policy version.

Unknown classification, unknown destination, missing purpose, or unavailable policy evaluation must fail closed. An adapter must not send first and ask permission later. Log the decision, recipient, purpose, classification, redaction outcome, payload digest/reference (not secret payload contents), actor, task, and correlation ID. Do not place restricted values in logs.

## 13. Financial and resource authorization

Resource access is not financial authorization. The default is **no new spend**. Paid API calls, paid tiers, add-ons, usage-based services, automatic overages, and any fallback that may create a charge are denied unless an explicit Owner authorization is bound to the provider/product, purpose, amount or ceiling, and validity period. The 24-hour delegation rule never authorizes spend. If an included entitlement or free quota is unavailable or uncertain, queue, wait, reassign, or fail safely; never silently fall back to a billable route.

## 14. Policy decision and execution broker boundary

All consequential external actions must follow one server-enforced path:

1. Agent or human submits a normalized action proposal.
2. Policy Decision Point evaluates identity, scope, classification, risk, permissions, spend implications, preconditions, and approval state.
3. Required approval is obtained and bound to exact action parameters.
4. Execution Broker revalidates policy and approval immediately before execution.
5. Broker uses scoped credentials, allowlists, idempotency, timeouts, rate limits, and preconditions.
6. Independent verification records actual outcome and side effects.
7. Audit links proposal, policy decision, approval, execution, verification, and evidence.

No provider adapter, agent, browser session, or plugin may bypass this path for consequential actions. Policy service failure, stale policy, missing evidence, or uncertain authorization must deny execution. Revocation and emergency stop must be propagated to the broker.

## 15. Independent assurance protections

CAO receives read access to relevant audit and evidence records and narrowly scoped authority to quarantine a result or stop an unsafe/unauthorized execution. CAO findings are append-only from ordinary delivery roles. Delivery leadership cannot suppress, edit, or retaliate against findings. CAO cannot silently change delivery artifacts or approve its own remediation. Any emergency stop must record actor, reason, target, time, scope, and follow-up review.

## 11. Security release gate

No production deployment until authentication, authorization, secrets, tenant isolation, event verification, audit, retention, incident response, backup/restore, and emergency revocation have been tested.
