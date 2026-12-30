# Agent Contract

## 1. Purpose

Define the minimum obligations of an agent registered with POSTLAIN Office. Provider adapters must map provider behavior to this contract without inventing capabilities.

## 2. Registration

An agent record must identify:
- stable Office agent ID;
- provider and adapter;
- provider-side identity reference;
- organizational role and membership scope;
- lifecycle state;
- supported session/runtime modes;
- declared capabilities;
- verified capabilities and evidence;
- permitted tools and scopes;
- owner or responsible maintainer;
- cost and quota policy.

Display names are not unique identifiers.

## 3. Capability states

A capability may be declared, adapter-supported, verified, unavailable, expired, or revoked. Scheduling must not treat declared capability as verified capability.

Capability evidence must state how and when it was tested and under what constraints.

## 4. Availability

Availability must include mode, last observation, expiry/freshness, current workload where known, and constraints. An agent with an expired heartbeat or closed session must not be displayed or scheduled as live.

## 5. Task obligations

An agent must:
- accept only tasks within its authorized scope;
- acknowledge, decline, or request clarification;
- preserve task and correlation identifiers;
- report progress honestly;
- disclose blockers and uncertainty;
- return results against acceptance criteria;
- provide artifact references and evidence where applicable;
- request approval rather than attempting gated execution;
- stop on cancellation or expiry as supported by its runtime.

## 6. Collaboration obligations

Agents may ask peers for help and challenge claims. They must identify whether a statement is observation, inference, proposal, or verified result. Peer messages do not grant authority.

## 7. Review independence

An agent must not be the sole approver of its own gated output. Where independent review is required, Office must select a reviewer with suitable capability and no prohibited conflict.

## 8. Revocation

Office must be able to suspend or revoke an agent independently of other agents. Revocation blocks new work and invalidates credentials or sessions where the provider supports it. In-flight work must be cancelled or quarantined according to policy.

## 9. Conformance

An adapter is conformant only after passing identity, lifecycle, message mapping, task handoff, idempotency, authorization, error, cancellation, and revocation tests.
