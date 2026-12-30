# Memory Contract

## 1. Purpose

Memory provides reusable, governed context. It is not an unrestricted transcript archive and must not silently turn unverified agent output into organizational truth.

## 2. Scopes

- Organization
- Project
- Agent
- Task
- User

Each record belongs to an explicit scope. Access is evaluated at retrieval time. Scope inheritance must be explicit and must never widen access implicitly.

## 3. Memory record

A memory record should contain:
- stable ID and version;
- scope and scope owner;
- concise claim or instruction;
- source references;
- author/origin;
- verification status and evidence;
- confidence or uncertainty;
- created and last-verified times;
- validity window or review trigger;
- sensitivity classification;
- access policy;
- supersession or conflict links.

## 4. Admission

Before promotion into memory:
1. identify the originating source;
2. distinguish fact, preference, decision, inference, and proposal;
3. assess relevance and expected durability;
4. verify where the claim requires verification;
5. check sensitivity and access rights;
6. detect conflict with existing memory;
7. assign scope and retention;
8. record provenance.

Unverified research or agent speculation must not be promoted as established fact.

## 5. Retrieval

Retrieval must enforce scope, permission, freshness, relevance, and sensitivity. The result should expose provenance and uncertainty to the consuming agent. If access is denied, the system must not leak the record through summaries or metadata.

## 6. Conflict handling

Do not silently overwrite conflicting memory. Preserve both claims, identify their sources and timestamps, and request authorized resolution. Decisions supersede older decisions only when the decision authority and scope are valid.

## 7. Lifecycle

Memory may be candidate, active, stale, disputed, superseded, restricted, or deleted. Changes must preserve version history according to retention policy.

## 8. User memory

User-scoped memory is private by default. Sharing it with an agent, project, or organization requires an explicit policy and authorization. Membership in a project does not imply access to personal memory.

## 9. Retention and deletion

Apply defined retention and deletion rules. Avoid storing secrets and unnecessary sensitive information. Deletion must propagate to derived indexes and caches where applicable, subject to documented legal and audit constraints.
