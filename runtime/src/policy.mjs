export const POLICY_VERSION = "1.0.0-runtime.1";
export const EGRESS_POLICY_VERSION = "1.0.0-runtime.1";

const CLASSIFICATION_RANK = Object.freeze({ public: 0, internal: 1, confidential: 2, restricted: 3 });

export function scopeMatches(principal, scope) {
  if (!scope || typeof scope !== "object" || scope.organization_id !== principal.organizationId) return false;
  if (scope.project_id !== undefined && !principal.projects.includes("*") && !principal.projects.includes(scope.project_id)) return false;
  return true;
}

function hasPermission(principal, permission, resource) {
  return principal.permissions.includes(permission) ||
    principal.permissions.includes(`${permission}:${resource}`) ||
    principal.permissions.includes(`${permission}:*`);
}

export function evaluateAction(principal, request, context = {}) {
  if (!principal || !scopeMatches(principal, request?.scope)) return deny("identity_or_scope_invalid");
  if (typeof request.request_id !== "string" || typeof request.correlation_id !== "string" ||
      typeof request.action !== "string" || typeof request.resource !== "string" ||
      !request.parameters || typeof request.parameters !== "object" || Array.isArray(request.parameters) ||
      typeof request.idempotency_key !== "string" || request.idempotency_key.length < 8) {
    return deny("malformed_action_request");
  }
  if (context.policyCurrent !== true) return deny("policy_unavailable_or_stale");

  const family = request.action_family;
  if (family === "read_existing_resource") {
    return hasPermission(principal, "resource:read", request.resource)
      ? allow("scoped_read_permitted")
      : deny("read_permission_missing");
  }

  if (family === "mutate_existing_resource") {
    if (!hasPermission(principal, "resource:write", request.resource)) return deny("write_permission_missing");
    if (context.singleWriterLeaseValid !== true) return deny("single_writer_lease_missing");
    if (typeof request.recovery_plan !== "string" || request.recovery_plan.trim().length < 8) return deny("recovery_plan_missing");
    if (context.activeCaoHold === true) return deny("cao_hold_active");
    if (context.approvalValid === true) return allow("approved_mutation_permitted");
    if (principal.delegatedActions.includes(request.action)) return allow("delegated_mutation_permitted");
    return { effect: "require_approval", reason: "approval_or_delegation_required", policy_version: POLICY_VERSION };
  }

  if (["new_spend_or_billable_usage", "legal_commitment", "irreversible_high_impact_change", "change_owner_authority_or_security_policy"].includes(family)) {
    return deny("owner_reserved_action_requires_explicit_owner_authorization");
  }
  return deny("unknown_action");
}

export function evaluateEgress(principal, request, trusted = {}) {
  if (!principal || !scopeMatches(principal, request?.scope)) return deny("identity_or_scope_invalid");
  if (typeof request.destination !== "string" || typeof request.purpose !== "string" ||
      typeof request.correlation_id !== "string" || !Array.isArray(request.artifact_ids) ||
      request.artifact_ids.length === 0 || typeof request.payload_digest !== "string" ||
      !/^sha256:[a-f0-9]{64}$/i.test(request.payload_digest)) return deny("malformed_egress_request");

  const destination = trusted.destination;
  if (!destination || destination.enabled !== 1 || destination.url !== request.destination) return deny("destination_not_registered");
  if (!trusted.purposeAllowed) return deny("purpose_not_allowlisted");
  if (!trusted.payloadReview || trusted.payloadReview.state !== "verified" ||
      trusted.payloadReview.payload_digest !== request.payload_digest) return deny("trusted_minimization_attestation_missing");
  if (!Array.isArray(trusted.artifacts) || trusted.artifacts.length !== request.artifact_ids.length) return deny("artifact_metadata_missing");

  const classes = trusted.artifacts.map((item) => item.classification);
  if (classes.some((value) => !Object.hasOwn(CLASSIFICATION_RANK, value))) return deny("unknown_classification");
  const highest = classes.reduce((a, b) => CLASSIFICATION_RANK[a] >= CLASSIFICATION_RANK[b] ? a : b);
  if (highest === "restricted") return deny("restricted_data_egress_prohibited");

  if (highest === "confidential" && trusted.confidentialGrantValid !== true) return deny("confidential_egress_grant_missing");
  if (highest === "internal" && trusted.internalGrantValid !== true) return deny("internal_egress_rule_missing");

  return {
    effect: "allow",
    reason: "trusted_egress_conditions_satisfied",
    payload_classification: highest,
    policy_version: EGRESS_POLICY_VERSION,
  };
}

function allow(reason) {
  return { effect: "allow", reason, policy_version: POLICY_VERSION };
}
function deny(reason) {
  return { effect: "deny", reason, policy_version: POLICY_VERSION };
}
