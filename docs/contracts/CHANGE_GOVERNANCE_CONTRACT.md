# Change Governance Contract

## Purpose
Govern routine improvement without turning every reversible internal change into an Owner interruption, while keeping reserved boundaries Owner-controlled. Applies to policy, architecture, code, workflow, provider adapters, routing, memory, evaluation and operations.

## Required change record
Every non-trivial change records: stable ID; requester and accountable owner; exact scope and affected resources; problem/evidence/root-cause hypothesis; measurable expected outcome; baseline; risk, reversibility and blast radius; security/privacy classification and external disclosure; provider/license/maintenance/compatibility review; resource/quota impact and billable-risk statement; test plan and acceptance thresholds; independent reviewer; rollout and rollback/compensation plan; authority, decision, rationale and evidence; post-change result, regressions and closure state.

## Decision classes
- **A: low-risk, reversible, internal.** Director may authorize within policy if there is no new spend, material external disclosure, permission/security boundary change, legal commitment or irreversible impact. Requires one accountable writer, independent review and demonstrated rollback.
- **B: material but reversible.** Director decision plus independent domain/security review. Changes to Owner-reserved policy, credentials or external disclosure move to Class C.
- **C: Owner-reserved.** Explicit Owner authorization before execution for new spend, prohibited/unapproved disclosure, legal commitments, irreversible/high-impact production changes, Owner-authority/security-policy changes, and other reserved actions. Silence after 24 hours never authorizes Class C.

## Research and adoption lifecycle
1. State a falsifiable hypothesis and baseline.
2. Compare alternatives by capability, evidence, maturity, maintenance, security, licensing, compatibility, resource use and operational complexity.
3. Test in isolation with non-sensitive fixtures.
4. Evaluate against predefined thresholds.
5. Approve within the correct decision class.
6. Roll out incrementally with monitoring and tested rollback.
7. Record actual outcome and regressions. Never redefine targets after failure to manufacture success.

## Prohibited shortcuts
No cosmetic patch hiding root cause; no metric manipulation or retroactive weakening of acceptance criteria; no production experiment without authorization and rollback; no self-approval; no automatic dependency/provider/model/paid-service adoption without review. Savings never justify material quality or security degradation.

## Lifecycle
proposed, under_review, approved, rejected, blocked_owner_authorization, in_progress, verifying, rolled_back, completed, superseded. Every transition records actor, time, rationale, evidence and correlation. Completion requires post-change verification.
