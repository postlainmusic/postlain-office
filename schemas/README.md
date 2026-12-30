# Contract schemas v1

This directory contains versioned JSON Schema Draft 2020-12 contracts. The initial set covers CAP envelopes, agents, tasks, memory, approvals, policy decisions, egress decisions, execution records, broker permits, execution receipts, independent verification records, CAO findings, and audit events.

## Compatibility rules

- Schema IDs are immutable within a published version. Breaking semantic or structural changes require a new major schema directory (for example, `v2`).
- Backward-compatible optional additions may be made only when consumers safely ignore unknown optional fields. Because current schemas use `additionalProperties: false`, additions require coordinated schema updates and compatibility tests.
- Provider-specific data belongs under namespaced CAP `extensions`; it cannot override core fields or policy semantics.
- Schema validation proves shape and primitive constraints only. Authorization, state transitions, exact approval binding, classification monotonicity, delivery verification, and policy behavior require server-side semantic tests.
- These schemas are contract baselines, not evidence that runtime enforcement exists.

## Run tests

Install `requirements-dev.txt`, then run:

```sh
python -m unittest discover -s tests -v
```

The test suite checks schema meta-validity, local references, representative positive and negative instances, no-spend denial representation, fail-closed egress representation, the 24-hour delivery anchor, broker permit binding, expiry/replay rejection, scope and principal binding, policy freshness, CAO holds, idempotency, and exact Owner spend authorization.

## Explicitly deferred protocol decisions

Transport, message signing, canonical serialization, maximum payload size, ordering guarantees, pagination, streaming, cancellation guarantees, and provider callback verification remain open. They must be resolved in a separate decision record before production adapters are declared conformant. No transport or cryptographic mechanism is implied by these schemas.
