# Common Agent Protocol (CAP)

## 1. Purpose

CAP is the provider-neutral internal contract used by Office and its adapters. Provider-specific APIs remain inside adapters. Office business logic must not depend on provider-specific message shapes.

This document defines the conceptual contract. The versioned JSON Schema Draft 2020-12 baseline is in `schemas/v1/`; see `schemas/README.md` and `docs/decisions/2026-12-31-contract-schema-baseline.md`. These schemas and tests establish a structural baseline, not production conformance or runtime enforcement.

## 2. Protocol principles

- Explicit versioning.
- Stable identifiers and correlation.
- Authenticated sender identity.
- Authorization separate from authentication.
- Idempotent command handling.
- Structured message types and status transitions.
- Context and artifact references instead of uncontrolled context copying.
- Capability and availability claims carry provenance and freshness.
- Provider-specific extensions are namespaced and cannot redefine core semantics.

## 3. Core envelope

Every protocol message should carry:

| Field | Meaning |
|---|---|
| protocol_version | CAP version |
| message_id | Unique message identifier |
| message_type | Typed operation or event |
| organization_id | Organization scope |
| sender | Authenticated principal reference |
| recipient | Agent, role, room, or service reference |
| conversation_id | Optional collaboration thread |
| task_id | Optional task correlation |
| correlation_id | End-to-end request correlation |
| causation_id | Message or event that caused this message |
| created_at | Sender timestamp |
| expires_at | Optional expiry |
| idempotency_key | Required for retryable commands |
| payload | Type-specific validated body |
| context_refs | Authorized context references |
| artifact_refs | Authorized artifact references |
| extensions | Namespaced optional provider metadata |

Timestamps are informational and must not replace server-side ordering or authorization checks.

## 4. Core message types

- `agent.hello`, `agent.heartbeat`, `agent.status`
- `capability.report`, `capability.verification`
- `task.offer`, `task.accept`, `task.decline`, `task.progress`, `task.result`, `task.cancel`
- `message.question`, `message.proposal`, `message.objection`, `message.decision`, `message.request`, `message.result`
- `context.request`, `context.grant`, `context.deny`
- `approval.request`, `approval.result`
- `artifact.created`, `artifact.updated`, `artifact.reference`
- `execution.started`, `execution.status`, `execution.completed`, `execution.failed`
- `event.ack`, `event.error`

## 5. Identity

An agent identity is an Office-managed identifier bound to a provider adapter and provider-side identity evidence. A display name is not an identity credential.

The adapter must authenticate inbound provider events and establish which registered agent/session they represent. Office must reject spoofed, expired, replayed, or incorrectly scoped events.

## 6. Capabilities

Capabilities must distinguish:
- declared capabilities;
- adapter-supported capabilities;
- independently verified capabilities;
- currently available capabilities.

Each capability record should include evidence source, verification time, version, constraints, and expiry or revalidation policy. A provider feature must not be inferred merely because another provider supports it.

## 7. Task handoff

A task offer includes a task reference, bounded instruction, acceptance criteria, deadline or expiry where relevant, permitted tools, permission scope, context references, and response requirements.

The receiver may accept, decline with reason, or request clarification. Acceptance does not itself authorize privileged external execution.

## 8. Context and artifacts

CAP carries references, not unrestricted data dumps. Each reference must be resolved through Office authorization and checked for scope, expiry, and current access.

Artifact references should include identifier, version, media type, integrity metadata where applicable, provenance, and access policy.

## 9. Delivery and error semantics

- Commands must be idempotent or explicitly non-retryable.
- Delivery is at-least-once where infrastructure requires it; consumers deduplicate by message and idempotency identifiers.
- Acknowledgement means received, not completed.
- Completion means the provider reports completion, not that Office has accepted the result.
- Errors use stable codes, retryability, safe descriptions, and correlation identifiers.
- Cancellation is a request; final cancellation state requires confirmation from the responsible runtime or an explicit Office termination record.

## 10. Compatibility

- Version major changes may break semantics and require coordinated migration.
- Minor versions add backward-compatible fields or message types.
- Unknown optional fields are ignored safely.
- Unknown required semantics must fail closed.
- Adapters must pass shared conformance tests before being marked compatible.

## 11. Adapter responsibilities

Each adapter must:
1. authenticate provider events;
2. map provider identity and session lifecycle;
3. translate messages and task states;
4. expose only verified provider capabilities;
5. enforce adapter-level credential boundaries;
6. report delivery, timeout, and failure honestly;
7. support revocation and credential rotation;
8. preserve correlation and idempotency;
9. avoid claiming persistent availability without evidence.

## 12. Open protocol decisions

Before production schemas are frozen, decide transport, signing, canonical serialization, payload size limits, event ordering, pagination, streaming, cancellation guarantees, and provider callback verification.
