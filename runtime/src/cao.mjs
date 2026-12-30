import { POLICY_VERSION } from "./policy.mjs";

export function isIndependentCao(principal) {
  return Boolean(principal && principal.role === "cao");
}

export async function recordCaoFinding(db, principal, input) {
  if (!isIndependentCao(principal)) {
    return { ok: false, reason: "cao_authority_required" };
  }
  if (!input || typeof input.title !== "string" || input.title.trim().length < 4 ||
      !["low", "medium", "high", "critical"].includes(input.severity) ||
      typeof input.evidence_digest !== "string" || !/^sha256:[a-f0-9]{64}$/i.test(input.evidence_digest)) {
    return { ok: false, reason: "malformed_cao_finding" };
  }

  const findingId = "finding." + crypto.randomUUID();
  const projectId = typeof input.project_id === "string" ? input.project_id : "";
  const resource = typeof input.resource === "string" ? input.resource : null;
  const quarantined = input.quarantine === true ? 1 : 0;

  await db.prepare(
    `INSERT INTO cao_findings (finding_id, organization_id, project_id, resource, severity, title, evidence_digest, reporter_id, reporter_role, quarantined, state)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,'cao',?9,'open')`
  ).bind(
    findingId, principal.organizationId, projectId, resource,
    input.severity, input.title.trim(), input.evidence_digest,
    principal.id, quarantined
  ).run();

  await db.prepare(
    `INSERT INTO audit_events (event_id, organization_id, correlation_id, actor_id, event_type, decision, reason_code, policy_version, payload_digest)
     VALUES (?1,?2,?3,?4,'cao_finding','recorded',?5,?6,?7)`
  ).bind(
    crypto.randomUUID(), principal.organizationId, input.correlation_id || findingId,
    principal.id, quarantined ? "finding_recorded_quarantined" : "finding_recorded",
    POLICY_VERSION, input.evidence_digest
  ).run();

  return { ok: true, finding_id: findingId, quarantined: Boolean(quarantined) };
}

export async function activateCaoHold(db, principal, input) {
  if (!isIndependentCao(principal)) {
    return { ok: false, reason: "cao_authority_required" };
  }
  if (!input || typeof input.finding_id !== "string" || input.finding_id.length < 1) {
    return { ok: false, reason: "finding_id_required" };
  }

  const finding = await db.prepare(
    "SELECT finding_id, resource FROM cao_findings WHERE finding_id = ?1 AND organization_id = ?2"
  ).bind(input.finding_id, principal.organizationId).first();
  if (!finding) {
    return { ok: false, reason: "finding_not_found" };
  }

  const holdId = "hold." + crypto.randomUUID();
  const resource = typeof input.resource === "string" ? input.resource : (finding.resource ?? null);

  await db.prepare(
    "INSERT INTO cao_holds (hold_id, organization_id, resource, state, finding_id) VALUES (?1,?2,?3,'active',?4)"
  ).bind(holdId, principal.organizationId, resource, finding.finding_id).run();

  await db.prepare(
    `INSERT INTO audit_events (event_id, organization_id, correlation_id, actor_id, event_type, decision, reason_code, policy_version)
     VALUES (?1,?2,?3,?4,'cao_hold','deny','cao_hold_activated',?5)`
  ).bind(
    crypto.randomUUID(), principal.organizationId, input.correlation_id || holdId,
    principal.id, POLICY_VERSION
  ).run();

  return { ok: true, hold_id: holdId, finding_id: finding.finding_id, resource, state: "active" };
}

export async function recordVerification(db, principal, input) {
  if (!principal || !["cao", "qa", "owner"].includes(principal.role || "")) {
    return { ok: false, reason: "independent_verifier_role_required" };
  }
  if (!input || !["execution", "finding", "hold"].includes(input.subject_type) ||
      typeof input.subject_id !== "string" || !["pass", "fail", "inconclusive"].includes(input.result) ||
      typeof input.evidence_digest !== "string" || !/^sha256:[a-f0-9]{64}$/i.test(input.evidence_digest)) {
    return { ok: false, reason: "malformed_verification_record" };
  }

  const verificationId = "ver." + crypto.randomUUID();
  await db.prepare(
    `INSERT INTO verification_records (verification_id, organization_id, subject_type, subject_id, verifier_id, verifier_role, result, evidence_digest)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8)`
  ).bind(
    verificationId, principal.organizationId, input.subject_type, input.subject_id,
    principal.id, principal.role, input.result, input.evidence_digest
  ).run();

  return { ok: true, verification_id: verificationId, result: input.result };
}

export async function releaseCaoHold(db, principal, input) {
  if (!isIndependentCao(principal)) {
    return { ok: false, reason: "cao_authority_required" };
  }
  if (!input || typeof input.hold_id !== "string" || typeof input.verification_id !== "string") {
    return { ok: false, reason: "hold_and_verification_required" };
  }

  const hold = await db.prepare(
    "SELECT hold_id, finding_id, state FROM cao_holds WHERE hold_id = ?1 AND organization_id = ?2"
  ).bind(input.hold_id, principal.organizationId).first();
  if (!hold || hold.state !== "active") {
    return { ok: false, reason: "active_hold_not_found" };
  }

  const verification = await db.prepare(
    "SELECT verification_id, subject_type, subject_id, result, verifier_role FROM verification_records WHERE verification_id = ?1 AND organization_id = ?2"
  ).bind(input.verification_id, principal.organizationId).first();
  if (!verification || verification.result !== "pass" ||
      (verification.subject_id !== hold.hold_id && verification.subject_id !== hold.finding_id)) {
    return { ok: false, reason: "independent_verification_required" };
  }

  const releasedAt = new Date().toISOString();
  await db.prepare(
    "UPDATE cao_holds SET state = 'released', released_at = ?1 WHERE hold_id = ?2 AND state = 'active'"
  ).bind(releasedAt, hold.hold_id).run();

  await db.prepare(
    `INSERT INTO audit_events (event_id, organization_id, correlation_id, actor_id, event_type, decision, reason_code, policy_version)
     VALUES (?1,?2,?3,?4,'cao_hold','allow','cao_hold_released_with_verification',?5)`
  ).bind(
    crypto.randomUUID(), principal.organizationId, input.correlation_id || hold.hold_id,
    principal.id, POLICY_VERSION
  ).run();

  return { ok: true, hold_id: hold.hold_id, state: "released", released_at: releasedAt };
}
