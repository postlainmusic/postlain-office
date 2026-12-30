# Data Architecture

## 1. Data principles

Office stores the minimum durable data required to coordinate work, enforce governance, preserve provenance, and support recovery. It must not become an indiscriminate archive of every provider conversation.

Data is scoped, classified, access-controlled, versioned where needed, and subject to retention and deletion rules.

## 2. Logical domains

### Identity and organization
- organizations
- users
- memberships
- roles
- agent_providers
- agents
- agent_sessions
- agent_capabilities
- capability_evidence

### Workspace and delivery
- workspaces
- projects
- project_members
- tasks
- task_dependencies
- task_assignments
- task_state_transitions
- milestones

### Collaboration
- conversations
- conversation_members
- messages
- events
- handoffs
- meeting_sessions
- decisions
- objections

### Context and memory
- memories
- memory_versions
- knowledge_sources
- context_snapshots
- context_grants
- retrieval_records

### Artifacts and execution
- artifacts
- artifact_versions
- artifact_access
- execution_runs
- execution_steps
- external_resource_refs

### Governance and assurance
- policies
- permissions
- approval_requests
- approval_decisions
- audit_events
- evaluations
- verification_runs
- quota_usage
- change_records
- portfolio_allocations
- resource_leases
- assurance_findings
- verification_records
- provider_qualification_records

These are logical groups, not a finalized physical schema. Normalize and index only after query patterns, tenancy, retention, and transaction boundaries are designed.

## 3. Memory scopes

1. Organization Memory: approved knowledge available across the organization.
2. Project Memory: knowledge scoped to a project and its authorized members.
3. Agent Memory: agent-specific operational context, preferences, and learned constraints.
4. Task Memory: temporary context and decisions scoped to a task.
5. User Memory: user-specific context, accessible only under explicit user and organization policy.

Memory scopes are not interchangeable. Access to a project does not imply access to a user's private memory.

## 4. Memory versus research

- **Memory** stores distilled knowledge already established or accepted, with source and validity.
- **Research Intelligence** gathers new information and evidence for a current question.
- Research output does not automatically become trusted memory.
- A memory candidate must pass provenance, relevance, conflict, sensitivity, and retention checks before promotion.

## 5. Provenance and freshness

A memory or knowledge record should include:
- source type and source reference;
- author or originating agent;
- created and last-verified timestamps;
- confidence or verification state;
- scope and access policy;
- version and supersession relationship;
- expiry or review trigger where applicable.

Conflicting records must be preserved as conflicts until resolved. Do not silently overwrite one claim with another.

## 6. Event and message storage

Messages and events are separate concepts:
- Messages are human- or agent-readable communication.
- Events record state transitions and facts used by the system.

Events should be append-oriented and include actor, action, target, scope, timestamp, correlation, and relevant outcome. Corrections should be represented by additional events rather than rewriting audit history.

## 7. Artifact storage

Metadata and references belong in the relational store. Binary objects may live in R2 or another approved object store.

Artifact metadata should include owner, project/task scope, version, media type, size, integrity digest, storage reference, provenance, classification, and retention policy.

GitHub remains the source of truth for code. Office may index commit and file references but must not create a competing mutable source tree.

## 8. Retention and deletion

Define retention separately for messages, provider payloads, audit events, memories, artifacts, and execution logs. Legal or user deletion requirements must be reconciled with audit integrity and backup lifecycle.

Do not store secrets in messages, memory, or artifacts. Sensitive values require dedicated secret-management systems and redaction from logs.

## 10. Data classification and outbound transfer

Confidentiality is the default. Every persisted data object and every assembled outbound context payload must carry a classification and provenance. Minimum classes:

- **Public:** explicitly approved for public release.
- **Internal:** non-public organization information; external transfer denied unless an explicit destination/purpose policy permits it.
- **Confidential:** project, operations, personnel/agent, business, or Owner-related information; external transfer requires explicit recipient and purpose authorization.
- **Restricted:** secrets, credentials, authentication material, private user memory, and highly sensitive Owner/financial data. Never include in model prompts, ordinary logs, or general-purpose external tool payloads.

Classification is not inherited as a downgrade. A derived context payload receives the most restrictive classification of its contents unless an authorized transformation proves that sensitive fields have been removed. Unknown classification is treated as Restricted until resolved.

All outbound provider prompts, context attachments, file uploads, browser submissions, webhooks, and external tool calls pass a server-side egress policy before transmission. The decision records initiating principal, task/project, recipient, purpose, source classifications, minimized fields, redaction result, approval, policy version, timestamp, and correlation ID. Store payload digests or safe references rather than copying sensitive payloads into audit logs.

A transfer is denied when the recipient, purpose, classification, authorization, or policy result is unknown. User Memory remains private by default and is never included in organization/project context without explicit user authorization and policy permission.

## 11. Resource and spend records

Track separately:
- resource capacity and availability;
- included provider subscription entitlements;
- free-tier quota and observed usage;
- explicitly Owner-approved billable allowance;
- estimated versus authoritative usage;
- possible-charge and overage indicators.

A task budget or available credential does not authorize spending. Billable use is denied unless a valid Owner authorization specifies provider/product, purpose, ceiling, and validity period. No automatic paid fallback or overage is allowed. Quota exhaustion or uncertain entitlement results in queue, wait, reassign, or safe failure.

## 9. Candidate infrastructure

D1 may hold relational workflow and organization data. Durable Objects may coordinate realtime room state. Queues may buffer asynchronous events. R2 may store binary artifacts. Workflows may coordinate durable multi-step jobs.

The physical schema and partition strategy must be validated against actual workload and platform constraints before deployment.


## 12. Retention policy reference

Category-level handling and deletion requirements are defined in `docs/governance/DATA_RETENTION_POLICY.md`. Exact numeric retention periods require legal/privacy review and Owner approval before production personal or sensitive data is collected.
