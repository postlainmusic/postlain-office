# Approval Contract

## 1. Purpose

Approval separates proposing an action from authorizing and executing it. A model response, manager message, peer consensus, or task assignment is not an approval unless it is recorded through this contract by an authorized principal.

## 2. Approval request

An approval request must identify:
- request ID;
- requester and accountable task owner;
- organization, project, and task scope;
- exact action and target resource;
- intended effect and material parameters;
- risk classification;
- reason and supporting evidence;
- permissions and credentials required;
- reversibility and rollback plan;
- expiry;
- idempotency key where applicable.

Vague requests such as “approve the deployment” are insufficient if the target, environment, and effect are ambiguous.

## 3. Authorized approver

The policy engine determines eligible approvers from role, scope, action, risk, and policy. The requesting agent cannot nominate itself as the sole approver of its own gated action. Human-gated operations require an authorized human decision.

## 4. Decision states

`pending`, `approved`, `rejected`, `expired`, `withdrawn`, `revoked`, `consumed`, and `execution_failed`.

A decision records approver identity, timestamp, scope, policy version, decision, and rationale. Approval is bound to the exact action parameters and target. Material changes require a new approval.

## 5. Execution

Execution may begin only after server-side policy validation confirms:
- approval is valid and unexpired;
- action parameters match the approved request;
- requester and executor remain authorized;
- required credentials are active;
- no revocation, cancellation, or policy change invalidates the request.

Approval does not guarantee execution success.

## 6. Verification

After execution, Office records actual outcome, external confirmation, side effects, evidence, and any discrepancy from the approved intent. A successful tool response is not automatically proof that the intended real-world outcome occurred.

## 7. Revocation and emergency stop

Authorized principals may revoke an unconsumed approval. Office must provide an emergency stop for relevant execution pathways. In-flight operations must report whether they were stopped, completed, or remain uncertain.

## 8. Audit

Approval request, policy evaluation, decision, execution, and verification are linked by correlation identifiers and retained according to audit policy.
