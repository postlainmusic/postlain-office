# Phase 0 Internal Adversarial Review

**Date:** 2026-12-31  
**Repository:** `postlainmusic/postlain-office`  
**Reviewed ref:** `main`  
**Review type:** Internal adversarial review by the implementation assistant  
**Independence:** Not independent; this review does not satisfy the formal independent-review gate.

## 1. Executive result

The Phase 0 documentation and reference-test baseline is substantial, but this adversarial pass found several places where the reference models accept caller-supplied claims instead of independently deriving the authorization result. These are not evidence of a deployed exploit because there is no production runtime yet. They are concrete contract/test gaps that must be closed before the corresponding runtime gates can be accepted.

**Decision:** Keep formal Phase 0 acceptance open pending an independent reviewer. Do not treat the earlier 51 passing reference tests as proof of production enforcement. The two added negative tests are awaiting the latest CI run. Carry the findings below into Phase 1 implementation and acceptance tests.

## 2. Scope and evidence inspected

Reviewed the current `main` versions of:
- `policies/v1/action-policy.json`
- `policies/v1/egress-matrix.json`
- `docs/contracts/POLICY_DECISION_CONTRACT.md`
- `docs/contracts/APPROVAL_CONTRACT.md`
- `docs/contracts/QUALITY_ASSURANCE_CONTRACT.md`
- `docs/contracts/CHANGE_GOVERNANCE_CONTRACT.md`
- `docs/contracts/PORTFOLIO_SCHEDULING_CONTRACT.md`
- `docs/architecture/THREAT_MODEL.md`
- `docs/audits/PHASE_0_INDEPENDENT_REVIEW_PACKET.md`
- `docs/audits/PHASE_0_TRACEABILITY_MATRIX.md`
- `tests/contract_validation.py`
- `tests/broker_conformance.py`
- `tests/phase0_governance_conformance.py`
- `tests/repository_consistency.py`

This was a source-level adversarial review. It did not execute a deployed broker, PDP, provider adapter, identity service, or CAO enforcement path.

## 3. Findings

### IR-01: Permit/request identity binding gap (reference-test fix committed; runtime gate remains)

**Severity:** High  
**Evidence at discovery:** `broker_check` did not compare the permit idempotency key with the request. The reference check now compares request ID, idempotency key and correlation ID, with negative tests for mismatches. Commit `1232c6faed9e5385d9f03156fd33e0dd5bab9b01`.

**Why it matters:** A structurally valid permit can carry a different idempotency key from the normalized request and still pass this reference check, provided the request digest is otherwise correct. A production broker must have one canonical idempotency identity across request, permit, durable ledger and external operation. A mismatch must be rejected before any side effect.

**Disposition:** Reference-test portion fixed. The permit/request key mismatch now denies, and request/correlation ID mismatch cases are covered. Remaining runtime requirement: enforce a unique durable constraint/atomic reservation and reconcile uncertain outcomes before retry.

### IR-02: Spend reference evaluator trusts precomputed authorization booleans

**Severity:** High  
**Evidence:** `tests/contract_validation.py::evaluate_action` checks `authorization_current` and `within_ceiling` booleans supplied by the caller. It does not itself parse the authorization validity interval, compare the requested amount/currency to the authorized ceiling, or bind the authorization to the exact action/resource/task.

**Why it matters:** The test demonstrates behavior when a trusted upstream component has already calculated these facts. It does not prove that the system calculates them correctly or prevents an agent from supplying forged booleans. A production PDP must load the Owner authorization from trusted server-side storage and independently validate provider, product, purpose, amount, currency, validity, scope, revocation and remaining ceiling.

**Required fix/test:** Make the reference contract explicit that these are trusted PDP-derived facts, never agent request fields. Add negative cases for expired, not-yet-valid, revoked, wrong-provider/product/purpose/scope, currency mismatch, amount over ceiling, and cumulative spend exhaustion. Runtime tests must prove the authorization source cannot be agent-controlled.

### IR-03: Egress policy composition is not tested end-to-end

**Severity:** High  
**Evidence:** `evaluate_action` returns `require_approval` for the `external_data_egress` action family with reason `evaluate_egress_matrix`. The separate `evaluate_egress` function can allow or deny a payload, but the tests do not exercise a single PDP pipeline proving that the action-level result cannot be interpreted as permission to transmit before the egress-matrix result is allow.

**Why it matters:** Two individually tested functions do not prove that their orchestration is safe. An integration bug could treat `require_approval` as permission to proceed or omit the second evaluation.

**Required fix/test:** Define one composed PDP decision path: egress action classification -> payload classification -> exact destination and purpose resolution -> egress matrix -> required approval -> final decision. Add a test proving every egress request remains denied unless the composed result is explicitly allow, and that unknown/failed egress evaluation blocks broker execution.

### IR-04: Broker reference tests omit several binding and lifecycle invariants

**Severity:** High  
**Evidence:** The current broker reference check does not validate `permit.request_id`, `permit.idempotency_key`, `permit.correlation_id`, `permit.issued_at`, nonce uniqueness, or an exact credential-scope match against a trusted execution identity. The tests also model permit state as a mutable in-memory field, not an atomic one-time consumption operation.

**Why it matters:** These are authorization and replay boundaries, not optional metadata. A pure reference test can document expected behavior, but it cannot prove authenticity, atomicity, durable replay prevention, revocation race safety, or isolation from direct tool/provider execution.

**Required fix/test:** Add reference negative tests for all deterministic field bindings. In runtime, require cryptographically authenticated permits, bounded clock-skew rules, atomic nonce/permit consumption, durable idempotency, scoped credentials issued only to the broker, revocation revalidation, and tests that attempt broker bypass and concurrent replay.

### IR-05: Phase 0 audit narrative retains stale initial conclusions alongside later reconciliation status

**Severity:** Medium  
**Evidence:** The audit report's early executive result and sections 3-6 describe the initial unreconciled gaps and say broad runtime implementation should not begin; later reconciliation sections record that documentation and reference-test artifacts have since been added.

**Why it matters:** The chronology is useful, but readers can mistake the initial snapshot for the current decision. The top-level status should make the current state unambiguous while preserving the initial findings as historical evidence.

**Required fix:** Rewrite the top-level executive summary to say that F-01 through F-12 have documentation/contract/reference-test reconciliation artifacts, that final CI passed, and that formal Phase 0 acceptance remains pending independent review. Label sections 1-6 explicitly as the initial audit snapshot.

## 4. Positive controls confirmed

- Action and egress policy files are deny-by-default.
- The policy decision contract explicitly states that it is an interface contract, not a deployed authorization implementation.
- The broker contract explicitly documents that the broker reference model lacks cryptographic authenticity and atomic permit consumption.
- Approval semantics correctly distinguish verified delivery from request creation and do not turn 24-hour silence into Owner approval for reserved actions.
- Quality criteria treat missing evidence as inconclusive and critical defects as blockers.
- CAO is prohibited from editing delivery artifacts or approving its own remediation.
- Provider integrations are not falsely marked production-qualified.

## 5. Phase 0 and later-phase boundary

The review separates three kinds of evidence:

1. **Phase 0 design evidence:** policy, architecture, schemas, contracts, traceability and reference conformance tests.
2. **Independent acceptance evidence:** a qualified reviewer other than the author checks the reconciled material and records findings.
3. **Runtime enforcement evidence:** deployed identity, PDP, broker, durable permit/idempotency storage, CAO hold enforcement, provider adapters, audit integrity and adversarial integration tests.

Passing category 1 does not imply categories 2 or 3. This internal review is not category 2.

## 6. Required disposition

- Keep the independent-review gate open.
- Carry IR-01 through IR-04 into the Phase 1 runtime implementation and acceptance backlog.
- Correct the audit report narrative under IR-05.
- Do not provision paid services or incur new spend.
- Do not send confidential or restricted project data to external reviewers/providers without an explicit, policy-compliant disclosure authorization.
- Do not mark any runtime control implemented until its deployed behavior and negative tests are evidenced.
