# Contract Schema Baseline (2026-12-31)

## Decision

Adopt JSON Schema Draft 2020-12 as the first machine-readable contract format. The versioned baseline lives in `schemas/v1/` and defines shared primitives plus CAP envelope, Agent, Task, Memory, Approval, Policy Decision, Egress Decision, Execution, and Audit Event schemas.

## Scope and limits

Schemas are structural contracts. They do not independently authorize actions, prove identity, verify delivery, enforce state transitions, prevent spend, or inspect outbound payload contents. Runtime enforcement must implement the policy and broker path defined in the architecture and security documents.

The CAP envelope uses protocol version `1.0`. The schema does not freeze transport, signing, canonical serialization, payload limits, event ordering, pagination, streaming, cancellation guarantees, or callback verification. Those remain explicit pre-production decisions.

## Security invariants represented

- Approval supports `blocked_owner_authorization` and delivery evidence fields.
- Policy decisions distinguish allow, deny, and require-approval.
- Egress decisions carry source and assembled-payload classifications and explicit effects.
- Memory records require explicit scope and classification.
- Execution records correlate policy and approval references.
- Audit events carry actor, scope, timestamps, correlation, and optional integrity digests.

## Validation

Run `python -m unittest discover -s tests -v` after installing `requirements-dev.txt`. The suite validates schemas against Draft 2020-12, resolves local references, checks representative valid/invalid instances, and exercises governance representation cases.

## Follow-up required

1. Add exhaustive transition and cross-field semantic tests.
2. Define policy decision and egress policy matrices as executable fixtures.
3. Resolve the deferred CAP transport/security semantics.
4. Add CI execution once the repository's CI and dependency policy are selected.
5. Obtain independent security and architecture review before Phase 0 acceptance.

This decision establishes a testable baseline. It does not declare Phase 0 complete or runtime enforcement deployed.
