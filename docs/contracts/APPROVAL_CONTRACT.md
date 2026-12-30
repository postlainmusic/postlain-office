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

## 3A. Delivery evidence and 24-hour delegated decision

An approval request that may use the Owner response window must include:
- server-recorded `delivered_at` timestamp and delivery channel;
- delivery receipt or other verifiable delivery evidence;
- exact action, target, parameters, and decision scope delivered;
- policy version and the delegated-authority classification;
- response deadline computed as 24 hours after verified delivery.

The 24-hour rule is a delegated decision path, not implicit approval. After the deadline, the Director may decide only if the exact item is within current delegated authority and does not cross a reserved Owner boundary. The Director's decision record must include identity, timestamp, exact request/version, evidence considered, rationale, alternatives, and selected outcome.

The system must not infer delivery from request creation, message enqueue, or an unverified send attempt. If delivery cannot be proven, the 24-hour clock does not start. If the request is materially changed, a new delivery event and deadline are required.

The following remain blocked without explicit Owner authorization regardless of elapsed time: new spend or billable fallback; prohibited or unapproved external data disclosure; legal commitments; irreversible high-impact changes; changes to Owner authority or security policy. The Director cannot use the 24-hour path to approve a reserved-boundary action.

Add the terminal or waiting outcome `blocked_owner_authorization` when a request reaches the deadline but remains outside delegated authority. Preserve the request and escalate it; do not convert it to approved or expired in a way that obscures the reason.

## 4. Decision states

`pending`, `approved`, `rejected`, `expired`, `withdrawn`, `revoked`, `consumed`, `execution_failed`, and `blocked_owner_authorization`.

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

## 8. Machine-readable schema

The structural record baseline is `schemas/v1/approval.schema.json`. It represents delivery evidence, delegated-authority classification, response deadline, and the `blocked_owner_authorization` state. Runtime must additionally verify that `response_deadline` equals server-recorded `delivered_at` plus exactly 24 hours, that the delivery evidence is authentic, and that the action remains within the Director delegation. JSON Schema validation alone does not enforce these cross-field or authorization rules.

## 9. Audit

Approval request, policy evaluation, decision, execution, and verification are linked by correlation identifiers and retained according to audit policy.
