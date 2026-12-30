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
