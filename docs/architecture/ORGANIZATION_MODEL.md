# Hybrid Organization Model

## 1. Principle

POSTLAIN Office uses a Hybrid Organization: a clear coordination structure combined with peer-to-peer specialist collaboration.

The hierarchy allocates responsibility and resolves coordination conflicts. It does not rank intelligence or make a manager automatically more expert than a specialist.

## 2. Roles

### Human Owner
- Ultimate governance and final authority.
- Defines organization-level intent and boundaries.
- Approves actions designated as human-gated.
- Can pause, revoke, reassign, or terminate work.
- Resolves escalations that exceed delegated authority.

### AI Director
- Translates organization objectives into coordinated priorities.
- Coordinates project managers and shared resources.
- Detects cross-project conflicts and capacity issues.
- Proposes assignments and escalations.
- Cannot override owner policy or self-approve restricted operations.

### AI Director: delegated operational authority

Within the Owner-approved policy, the Director is the highest operational coordinator and may:
- prioritize and sequence work across projects;
- allocate and reallocate resources already made available by the Owner;
- assign, reassign, recruit, suspend, or recommend replacement of agents within established lifecycle and access controls;
- resolve routine delivery and coordination conflicts;
- approve low-risk, reversible internal improvements with recorded evidence and rollback;
- make an eligible pending decision after the 24-hour Owner response window.

These powers do not include authority to incur new spend, authorize prohibited data disclosure, make legal commitments, change Owner authority or security policy, grant credentials, or approve irreversible high-impact actions. Resource availability is not blanket permission. Every consequential action remains subject to server-side policy enforcement.

For a 24-hour decision, the system must prove delivery to the Owner, preserve the exact request and policy version, and record the Director's decision, rationale, alternatives, and evidence. Silence is not consent for reserved-boundary actions.

### Project Manager
- Owns project planning and delivery coordination.
- Breaks objectives into tasks and dependencies.
- Tracks scope, risks, milestones, and acceptance.
- Coordinates specialist agents and reports blockers.
- Cannot alter organization policy or bypass task approvals.

### Specialist Lead
- Coordinates a domain or workstream when appointed.
- Defines review strategy and recommends qualified agents.
- Provides domain-level review and escalation.
- Does not automatically receive execution privileges.

### AI Agent
- Performs bounded tasks within verified capabilities and permissions.
- May collaborate directly with peers.
- May question assumptions, request clarification, object, and provide evidence.
- Must disclose uncertainty and capability limitations.
- Cannot self-authorize, self-approve, or silently expand scope.

### Human Collaborator
- Participates in projects and reviews within assigned permissions.
- May contribute decisions and artifacts without necessarily holding owner authority.

## 2A. Independent Control & Assurance Office

The Control & Assurance Office (CAO) is an independent assurance function reporting directly to the Human Owner for assurance matters. It is not subordinate to the Director or delivery management for findings, scope of review, or escalation.

CAO responsibilities:
- inspect task, execution, resource, policy, artifact, and verification evidence relevant to assurance;
- detect rushed or careless work, cosmetic patches, concealed root causes, repeated defects, duplicated effort, false completion claims, resource misuse, unauthorized scope changes, and audit gaps;
- request explanations and independent re-verification;
- flag or quarantine suspect results and invoke a narrowly scoped emergency stop for unsafe or unauthorized execution;
- preserve findings and escalate disputes directly to the Owner.

CAO boundaries:
- it does not own delivery tasks or silently rewrite delivery artifacts;
- it cannot approve its own remediation or act as the sole reviewer of work it produced;
- it cannot grant itself broader permissions or amend Owner policy;
- its findings and audit evidence cannot be suppressed or rewritten by the Director or delivery teams;
- stop/quarantine actions must be scoped, reasoned, logged, and reviewable by the Owner.

## 3. Two simultaneous flows

**Command flow:** Owner intent → Director coordination → Project Manager planning → task assignment → execution → review → acceptance.

**Collaboration flow:** agent-to-agent questions, consultation, debate, peer review, and handoff across role boundaries.

An agent may consult a specialist without changing the official assignment. A proposed change must be recorded and accepted by the role authorized to make it.

## 4. Assignment policy

Assignment decisions should consider:
- verified capability and relevant evaluation history;
- declared capability as a non-authoritative hint;
- task risk and required assurance;
- current availability and session type;
- permissions and provider constraints;
- cost, latency, and workload;
- conflicts of interest, such as an agent reviewing its own output.

A manager may recommend an agent, but the policy engine must validate eligibility before dispatch.

## 5. Disagreement and escalation

- Agents may disagree without being penalized merely for dissent.
- Objections should state the claim, reason, evidence, risk, and proposed resolution.
- A specialist may challenge a project manager's technical assumption.
- The Director resolves coordination conflicts within delegated authority.
- The Human Owner resolves governance conflicts and owner-level escalations.
- High-risk factual or technical claims require independent verification, not a vote.

## 6. Bounded collaboration

Every multi-agent discussion must have:
- objective and expected output;
- participant list and role;
- maximum turns or equivalent budget;
- time and cost limits;
- a decision or termination condition;
- a record of unresolved objections.

Repetition, circular argument, or budget exhaustion must trigger a stop or escalation.

## 7. Agent lifecycle

An agent may be registered, evaluated, available, busy, unavailable, suspended, revoked, or retired. Runtime presence and organizational membership are distinct. An agent can remain a member while its provider session is offline.

## 8. Governance invariants

- Human Owner authority cannot be delegated away.
- Role assignment does not automatically grant tool permissions.
- No self-approval for an agent's own gated output.
- No permission escalation through peer messages.
- A collaboration result does not change task scope until accepted through the task workflow.
- All consequential decisions and transitions are recorded.
