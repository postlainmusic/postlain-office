# Contract Schema Baseline (2026-12-31)

## Decision

Adopt JSON Schema Draft 2020-12 as the first machine-readable contract format. The versioned baseline lives in `schemas/v1/` and defines shared primitives plus CAP envelope, Agent, Task, Memory, Approval, Policy Decision, Egress Decision, Execution, Broker Permit, Execution Receipt, Verification Record, CAO Finding, Change Record, Portfolio Allocation, and Audit Event schemas.

## Scope and limits

Schemas are structural contracts. They do not independently authorize actions, prove identity, verify delivery, enforce state transitions, prevent spend, or inspect outbound payload contents. Runtime enforcement must implement the policy and broker path defined in the architecture and security documents.

The CAP envelope uses protocol version `1.0`. Its semantic protocol baseline is recorded in `docs/decisions/2026-12-31-cap-v1-protocol-decisions.md`; provider-specific authentication and cryptographic key implementation remain a pre-production qualification gate.

## Security invariants represented

- Approval supports `blocked_owner_authorization` and delivery evidence fields.
- Policy decisions distinguish allow, deny, and require-approval.
- Egress decisions carry source and assembled-payload classifications and explicit effects.
- Memory records require explicit scope and classification.
- Execution records correlate policy and approval references.
- Audit events carry actor, scope, timestamps, correlation, and optional integrity digests.

## Validation

Run `python -m unittest discover -s tests -p '*.py' -v` after installing `requirements-dev.txt`. The suite validates schemas against Draft 2020-12, resolves local references, checks representative valid/invalid instances, and exercises governance representation cases.

## Reconciliation status

The v1 schema set now includes broker/assurance, change-governance and portfolio-allocation records. Policy matrices and pure reference evaluators are exercised in GitHub Actions. CAP v1.0 semantics are documented. Remaining implementation-specific gates include provider-specific callback authentication, cryptographic key lifecycle, runtime state-transition enforcement, atomic broker permit consumption, durable side-effect idempotency, and external integration tests. These are Phase 1/3/6 runtime gates, not evidence of deployed controls. Independent security/architecture review remains required before Phase 0 is formally accepted.

This decision establishes a testable baseline. It does not declare Phase 0 complete or runtime enforcement deployed.
