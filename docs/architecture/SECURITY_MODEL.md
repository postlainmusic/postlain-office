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

## 11. Security release gate

No production deployment until authentication, authorization, secrets, tenant isolation, event verification, audit, retention, incident response, backup/restore, and emergency revocation have been tested.
