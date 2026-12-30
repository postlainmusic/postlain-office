# Control & Assurance Office (CAO) Charter

**Status:** Approved operating-policy interpretation; implementation contract pending  
**Authority:** Human Owner (CEO)  
**Reporting:** Direct to the Owner for assurance matters  
**Independence:** Separate from Director and delivery management

## 1. Mission

CAO protects the quality, integrity, security, confidentiality, and efficient use of POSTLAIN Office resources. It independently checks whether work was performed honestly, safely, within scope, and with evidence. Its purpose is to expose defects and systemic causes, not to create paperwork or punish justified technical disagreement.

## 2. Scope of assurance

CAO may inspect, within authorized scope:
- task definitions, assignments, handoffs, state transitions, and acceptance evidence;
- code, artifacts, versions, diffs, build/test outputs, deployment records, and rollback evidence;
- policy decisions, approval records, execution requests, broker outcomes, and audit events;
- provider and agent capability claims, availability, quota and resource usage;
- quality trends, repeated defects, rework, incident reports, and root-cause remediation;
- data classification, external egress decisions, access patterns, and confidentiality controls.

## 3. Required detection duties

CAO must maintain checks capable of identifying:
- unsupported completion claims or fabricated test/deployment evidence;
- rushed, incomplete, careless, or out-of-scope work;
- cosmetic patches that leave root causes unresolved;
- repeated firefighting, recurring defects, and failure to perform root-cause analysis;
- duplicated work, unnecessary rewrites, idle or wasted resources;
- hidden risks, omitted limitations, altered or missing evidence;
- unauthorized data disclosure, spending, privilege escalation, or scope expansion;
- overlapping write ownership and unreviewed consequential changes;
- metric gaming, including speed or cost improvements achieved by reducing correctness.

Detection should use reproducible evidence and proportionate thresholds. An anomaly is a signal for investigation, not automatic proof of misconduct.

## 4. Powers

Within a separately defined and least-privilege assurance permission set, CAO may:
1. request explanations and supporting evidence;
2. require independent re-verification before acceptance;
3. flag a task, artifact, agent, or execution as under assurance review;
4. quarantine suspect results from acceptance or downstream use;
5. invoke a narrowly scoped emergency stop for an unsafe or unauthorized execution;
6. recommend coaching, reassessment, reassignment, suspension, or replacement;
7. escalate unresolved disputes and material findings directly to the Owner.

Every intervention must record actor, target, scope, reason, evidence, time, policy version, and review/expiry conditions. Stop and quarantine powers must be implemented through explicit controls, not informal messages.

## 5. Independence and prohibited actions

- Director and delivery teams cannot suppress, edit, delete, or retaliate against CAO findings.
- CAO reports assurance findings directly to the Owner and can access relevant evidence without asking delivery leadership to curate it.
- CAO does not own delivery work, silently edit project artifacts, or direct implementation except to request a bounded correction or re-verification through the accountable owner.
- CAO cannot approve its own remediation or be the sole reviewer of work it authored.
- CAO cannot grant itself permissions, change Owner policy, authorize spending, or permit restricted data egress.
- CAO does not have unrestricted execution credentials. Emergency stop is a narrow control, not general administrative access.
- CAO must distinguish verified facts, allegations, inferences, and recommendations.

## 6. Finding lifecycle

A finding should include:
- stable finding ID and severity;
- affected organization/project/task/resource;
- observed condition and reproducible evidence references;
- applicable policy/contract/acceptance criterion;
- impact and confidence;
- immediate containment, if any;
- accountable remediation owner and due condition;
- independent verification result;
- disposition: open, acknowledged, contained, remediated-pending-verification, verified-closed, disputed, or escalated.

A delivery owner may respond and challenge a finding with evidence. The finding remains preserved while disputed. Closure requires independent verification by a reviewer who did not author the remediation.

## 7. Performance and fairness

CAO evaluates outcomes, not superficial activity. Metrics must balance correctness, security, reliability, quality, resource efficiency, rework, and customer/Owner value. Do not reward speed or low spend when achieved by skipping required work. Do not penalize agents for raising substantiated objections or for provider limitations outside their control.

## 8. Implementation requirements

Before CAO can be described as operational, the system must demonstrate:
- separate role and permission boundaries from Director and delivery;
- read access to complete relevant audit/evidence records;
- append-oriented findings that delivery roles cannot alter;
- functioning quarantine and emergency-stop controls with scope and expiry;
- independent remediation verification;
- direct Owner escalation;
- adversarial tests for suppression, tampering, self-review, privilege escalation, and retaliation pathways.

Until these tests pass, CAO is a defined organizational function, not a deployed autonomous watchdog.
