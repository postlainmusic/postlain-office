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

/**
 * IR-02: Independently validates a trusted server-side Owner spend authorization.
 * Never trusts caller-supplied `authorization_current` or `within_ceiling` booleans.
 */
export function evaluateSpendAuthorization(principal, request, spendAuth, nowMs = Date.now()) {
  if (!principal || !scopeMatches(principal, request?.scope)) {
    return deny("identity_or_scope_invalid");
  }
  if (!spendAuth || typeof spendAuth !== "object") {
    return deny("owner_spend_authorization_missing");
  }
  if (spendAuth.state !== "approved") {
    return deny(`owner_spend_authorization_${spendAuth.state || "invalid"}`);
  }
  if (spendAuth.approver_type !== "human" || spendAuth.approver_role !== "owner") {
    return deny("spend_approver_must_be_owner");
  }
  if (spendAuth.organization_id !== request.scope.organization_id) {
    return deny("spend_authorization_org_mismatch");
  }
  const reqProject = request.scope.project_id ?? "";
  if (spendAuth.project_id !== "" && spendAuth.project_id !== reqProject) {
    return deny("spend_authorization_project_mismatch");
  }
  if (spendAuth.provider !== request.parameters?.provider ||
      spendAuth.product !== request.parameters?.product ||
      spendAuth.purpose !== request.parameters?.purpose) {
    return deny("spend_authorization_target_mismatch");
  }
  if (spendAuth.scope_resource !== "*" && spendAuth.scope_resource !== request.resource) {
    return deny("spend_authorization_resource_mismatch");
  }
  const validFrom = Date.parse(spendAuth.valid_from);
  const expiresAt = Date.parse(spendAuth.expires_at);
  if (!Number.isFinite(validFrom) || !Number.isFinite(expiresAt)) {
    return deny("spend_authorization_validity_invalid");
  }
  if (nowMs < validFrom) return deny("spend_authorization_not_yet_valid");
  if (nowMs >= expiresAt) return deny("spend_authorization_expired");

  const amount = request.parameters?.amount;
  const currency = request.parameters?.currency;
  if (!Number.isInteger(amount) || amount < 0 || typeof currency !== "string" || currency.length < 1) {
    return deny("malformed_spend_request");
  }
  if (spendAuth.currency !== currency) return deny("spend_currency_mismatch");
  const remaining = spendAuth.ceiling_amount - spendAuth.spent_amount;
  if (!Number.isInteger(remaining) || amount > remaining) {
    return deny("spend_ceiling_exceeded");
  }
  return allow("owner_spend_authorization_verified");
}

/**
 * IR-03: Single composed PDP decision path.
 * Ensures an action with attached egress can never pass without explicit egress allow,
 * and egress alone can never authorize an action.
 */
export function evaluateComposed(principal, request, context = {}) {
  let egress = null;
  if (request?.egress) {
    const sameScope =
      request.egress.scope &&
      request.scope &&
      request.egress.scope.organization_id === request.scope.organization_id &&
      request.egress.scope.project_id === request.scope.project_id &&
      request.egress.scope.task_id === request.scope.task_id;
    const sameCorrelation = request.egress.correlation_id === request.correlation_id;
    egress = sameScope && sameCorrelation
      ? evaluateEgress(principal, request.egress, context.egressTrusted || {})
      : { effect: "deny", reason: "composed_egress_scope_or_correlation_mismatch", policy_version: EGRESS_POLICY_VERSION };
    if (egress.effect !== "allow") {
      return {
        effect: "deny",
        reason: "composed_egress_denied",
        policy_version: POLICY_VERSION,
        egress,
      };
    }
  }

  let spend = null;
  if (request?.action_family === "new_spend_or_billable_usage") {
    spend = evaluateSpendAuthorization(principal, request, context.spendAuthorization, context.nowMs);
    if (spend.effect !== "allow") {
      return {
        effect: "deny",
        reason: spend.reason,
        policy_version: POLICY_VERSION,
        egress,
        spend,
      };
    }
    if (context.activeCaoHold === true) {
      return { effect: "deny", reason: "cao_hold_active", policy_version: POLICY_VERSION, egress, spend };
    }
    return {
      effect: "allow",
      reason: "owner_spend_authorization_verified",
      policy_version: POLICY_VERSION,
      egress,
      spend,
    };
  }

  const actionDecision = evaluateAction(principal, request, context);
  return { ...actionDecision, egress, spend };
}

function allow(reason) {
  return { effect: "allow", reason, policy_version: POLICY_VERSION };
}
function deny(reason) {
  return { effect: "deny", reason, policy_version: POLICY_VERSION };
}
