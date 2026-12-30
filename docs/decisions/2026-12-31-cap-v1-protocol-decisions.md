# CAP v1.0 Protocol Decisions

**Status:** Phase 0 decision baseline. Provider-specific conformance remains a Phase 3 gate.

## 1. Scope and compatibility

CAP v1.0 is the internal, provider-neutral message contract. JSON is the canonical interchange representation. The current JSON Schema is normative for envelope shape; semantic rules below are normative for all adapters. Provider-native message formats remain inside adapters. Breaking changes require CAP v2; optional additions require coordinated schema and compatibility tests because unknown properties are rejected by the current schema.

## 2. Transport and delivery

- Control-plane requests use authenticated HTTPS with TLS. Provider callbacks must use the strongest provider-supported authentication/signature mechanism and be bound to the registered provider identity and session.
- CAP does not assume a persistent connection. Request/response, polling, and provider callbacks are adapter transport choices.
- Delivery is at-least-once where retries or queues are used. Consumers deduplicate commands by organization, message ID, and idempotency key.
- Acknowledgement means received, not accepted or completed.
- Server receive/commit order is authoritative. Sender timestamps are informational and cannot establish authorization or 24-hour approval deadlines.
- No global total ordering is promised. State transitions for a single task/resource must be serialized by its authoritative owner.
- A transport timeout means outcome unknown, not failed. Reconcile using idempotency and external operation references before retry.

## 3. Serialization, integrity and authentication

- Envelope and payload are UTF-8 JSON. Duplicate object keys are invalid.
- Digests/signatures are computed over a deterministic canonical representation defined by the implementation security profile. Raw JSON byte equality is not a semantic identity guarantee.
- Every authenticated service or provider callback must bind sender identity, organization, audience, message ID, expiry, and payload digest. Replay detection is mandatory.
- Algorithm, key format, rotation and signature header details are selected in the Phase 1 security implementation decision after runtime/platform compatibility tests. An adapter is not production-conformant until this profile is frozen and tested. TLS alone does not authenticate an external provider callback.
- Authentication establishes who sent a message; it never grants action permission.

## 4. Payload, artifacts and context

- Inline payloads are for bounded control messages, not bulk files or unrestricted conversation archives.
- Large content travels as an authorized artifact reference with immutable version, media type, size, digest, classification, provenance and expiry/access policy.
- Resolve every context/artifact reference at use time and re-check authorization, scope, classification and current version.
- The implementation must enforce a bounded maximum envelope/payload size before production. The exact numeric limit is a deployment capacity decision and must not be left to provider defaults.
- Streaming is not part of CAP v1.0 core semantics. A future extension must define chunk identity, ordering, integrity, cancellation and partial-result behavior before use.

## 5. Pagination and cancellation

- List operations use opaque, scoped, expiring cursors. Cursors are not authorization tokens; each page rechecks access.
- Cancellation is a request, not proof of termination. Terminal cancelled state requires provider confirmation or an Office-side termination record with partial side effects and cleanup status.
- If a provider cannot confirm cancellation, state remains cancel_requested/uncertain and the affected resource may remain quarantined.

## 6. Compatibility and errors

- Unknown required semantics fail closed. Unknown optional provider extensions are isolated under namespaced extensions and cannot override core fields.
- Errors have stable code, retryability, safe description, correlation ID, and optional retry-after.
- Retry only when idempotency semantics are defined. Non-idempotent actions must not be automatically retried.
- Adapters publish capability evidence, version, constraints, observation time and expiry. No feature is inferred from another provider.

## 7. Adapter qualification gate

Before an adapter is production-conformant, test identity binding, callback authenticity, expiry/replay, deduplication, ordering assumptions, schema compatibility, payload limits, pagination, timeout/uncertain outcomes, cancellation, revocation, credential isolation, egress policy, and capability claims. Record provider-specific limitations and exclude integrations that cannot meet required controls.

## 8. Deferred implementation choices

The exact signature algorithm/key storage, numeric payload cap, transport topology, cursor encoding, queue/stream implementation and provider callback mechanism are deliberately implementation-specific. They are not permission to omit the corresponding control. Each must be decided and tested before the first production adapter or runtime release.
