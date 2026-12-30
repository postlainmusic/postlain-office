# Task Contract

## 1. Task definition

Every task must have:
- stable task ID;
- organization and project scope;
- title and objective;
- requester and accountable owner;
- explicit scope and exclusions;
- acceptance criteria;
- risk classification;
- dependencies;
- permitted context and artifact references;
- permitted tools and execution scope;
- deadline or expiry when relevant;
- budget or quota;
- current state and state history.

A task without testable acceptance criteria is not ready for execution.

## 2. Lifecycle

Proposed initial states:

`draft` → `ready` → `assigned` → `accepted` → `in_progress` → `submitted` → `under_review` → `accepted`

Alternative terminal or exception states include `declined`, `blocked`, `cancel_requested`, `cancelled`, `rejected`, `failed`, and `expired`.

Only defined transitions are legal. Every transition records actor, reason, timestamp, and correlation. A provider saying “done” moves a task to submitted, not accepted.

## 3. Assignment

Assignment must check capability evidence, permissions, availability, workload, risk, cost, and conflicts. Assignment does not grant permissions beyond those explicitly attached to the task.

## 4. Clarification and change control

An agent may request clarification. If the answer changes scope, acceptance criteria, risk, permissions, or budget, the authorized owner must approve a task revision. Preserve prior versions.

## 5. Execution

Execution must be bounded by:
- explicit tool allowlist;
- resource and time budget;
- policy checks;
- approval requirements;
- idempotency strategy;
- cancellation and recovery plan.

## 6. Result submission

A result must include:
- outcome summary;
- acceptance-criteria mapping;
- artifact references and versions;
- tests or verification evidence;
- known limitations and unresolved risks;
- provider/runtime execution reference where available.

Claims without evidence must be labeled unverified.

## 7. Review and acceptance

Review checks correctness, completeness, security, scope, and evidence. The reviewer may accept, reject with reasons, request revision, or escalate. Review is distinct from human approval. A task reaches accepted only when the required acceptance authority has acted.

## 8. Cancellation and recovery

Cancellation is a stateful request. Office records whether the provider confirmed cancellation, whether work may still be running, and what cleanup is required. Partial side effects must be surfaced and reconciled.

## 9. Completion rule

A task is complete only when required acceptance criteria pass, mandatory approvals exist, verification evidence is recorded, and remaining risks are disclosed.
