from __future__ import annotations

import json
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker
from referencing import Registry, Resource

ROOT = Path(__file__).resolve().parents[1]
SCHEMA_DIR = ROOT / "schemas" / "v1"
FORMAT = FormatChecker()


def load_schema(name: str) -> dict:
    return json.loads((SCHEMA_DIR / f"{name}.schema.json").read_text())


def validate(name: str, instance: dict) -> list[str]:
    schema = load_schema(name)
    common_schema = json.loads((SCHEMA_DIR / "common.schema.json").read_text())
    registry = Registry().with_resource(
        "https://postlain.com/schemas/v1/common.schema.json",
        Resource.from_contents(common_schema),
    )
    validator = Draft202012Validator(schema, registry=registry, format_checker=FORMAT)
    errors = sorted(validator.iter_errors(instance), key=lambda e: list(e.path))
    return [error.message for error in errors]


def principal() -> dict:
    return {"id": "agent.director", "type": "agent", "role": "director"}


def scope() -> dict:
    return {"organization_id": "postlain"}


SAMPLES = {
    "cap-envelope": {
        "protocol_version": "1.0",
        "message_id": "msg.001",
        "message_type": "task.offer",
        "organization_id": "postlain",
        "sender": principal(),
        "recipient": {"id": "agent.builder", "type": "agent"},
        "correlation_id": "corr.001",
        "created_at": "2026-12-31T10:00:00Z",
        "payload": {"task_id": "task.001"},
    },
    "agent": {
        "agent_id": "agent.builder",
        "organization_id": "postlain",
        "provider": "example-provider",
        "adapter": "test-adapter",
        "role": "builder",
        "lifecycle_state": "active",
        "capabilities": [{"name": "code_review", "state": "verified"}],
        "permitted_tools": ["read_repo"],
    },
    "task": {
        "task_id": "task.001",
        "organization_id": "postlain",
        "title": "Validate contract",
        "objective": "Run contract tests",
        "requester": principal(),
        "accountable_owner": principal(),
        "acceptance_criteria": [
            {"id": "ac.1", "description": "Schema validates", "verification": "Automated test"}
        ],
        "risk_classification": "low",
        "permitted_tools": ["read_repo"],
        "state": "ready",
        "version": 1,
    },
    "memory": {
        "memory_id": "memory.001",
        "version": 1,
        "scope": "project",
        "scope_owner_id": "project.office",
        "claim": "CAP envelope schema version 1.0 is defined.",
        "kind": "decision",
        "author": principal(),
        "verification_status": "accepted",
        "classification": "internal",
        "access_policy": {"read": ["project.office"]},
        "lifecycle_state": "active",
    },
    "approval": {
        "request_id": "approval.001",
        "requester": principal(),
        "scope": scope(),
        "action": "deploy.production",
        "target": "worker:office",
        "parameters": {"environment": "production"},
        "risk_classification": "high",
        "reason": "Release candidate",
        "state": "pending",
    },
    "policy-decision": {
        "decision_id": "policy.001",
        "principal": principal(),
        "action": "repo.read",
        "resource": "repo:postlain-office",
        "scope": scope(),
        "effect": "allow",
        "reason_codes": ["policy_match"],
        "policy_version": "0.1.0",
        "evaluated_at": "2026-12-31T10:00:00Z",
        "correlation_id": "corr.001",
    },
    "egress-decision": {
        "egress_id": "egress.001",
        "principal": principal(),
        "destination": "https://provider.example/v1/messages",
        "destination_type": "ai_provider",
        "purpose": "Run approved public documentation research",
        "source_classifications": ["public"],
        "payload_classification": "public",
        "minimized": True,
        "effect": "allow",
        "reason_codes": ["public_data_approved"],
        "policy_version": "0.1.0",
        "evaluated_at": "2026-12-31T10:00:00Z",
        "correlation_id": "corr.001",
    },
    "execution": {
        "execution_id": "exec.001",
        "task_id": "task.001",
        "principal": principal(),
        "action": "repo.read",
        "target": "repo:postlain-office",
        "parameters": {},
        "status": "requested",
        "correlation_id": "corr.001",
    },
    "audit-event": {
        "event_id": "event.001",
        "event_type": "task.created",
        "actor": principal(),
        "organization_id": "postlain",
        "occurred_at": "2026-12-31T10:00:00Z",
        "recorded_at": "2026-12-31T10:00:01Z",
        "correlation_id": "corr.001",
        "outcome": "recorded",
    },
}


class SchemaTests(unittest.TestCase):
    def test_all_schemas_are_valid_and_have_unique_ids(self):
        ids = set()
        for path in sorted(SCHEMA_DIR.glob("*.schema.json")):
            schema = json.loads(path.read_text())
            Draft202012Validator.check_schema(schema)
            self.assertNotIn(schema["$id"], ids, path.name)
            ids.add(schema["$id"])

    def test_representative_valid_instances(self):
        for name, instance in SAMPLES.items():
            with self.subTest(schema=name):
                self.assertEqual(validate(name, instance), [])

    def test_required_fields_and_closed_objects(self):
        for name, instance in SAMPLES.items():
            with self.subTest(schema=name):
                self.assertTrue(validate(name, {}))
                invalid = dict(instance)
                invalid["unrecognized_privilege"] = True
                self.assertTrue(validate(name, invalid))

    def test_restricted_memory_is_explicitly_classified(self):
        memory = dict(SAMPLES["memory"])
        memory["classification"] = "restricted"
        self.assertEqual(validate("memory", memory), [])
        memory.pop("classification")
        self.assertTrue(validate("memory", memory))

    def test_reserved_approval_state_is_representable(self):
        approval = dict(SAMPLES["approval"])
        approval["state"] = "blocked_owner_authorization"
        self.assertEqual(validate("approval", approval), [])

    def test_egress_deny_is_representable(self):
        egress = dict(SAMPLES["egress-decision"])
        egress["effect"] = "deny"
        egress["reason_codes"] = ["unknown_classification"]
        self.assertEqual(validate("egress-decision", egress), [])

    def test_24_hour_clock_is_anchored_to_verified_delivery(self):
        delivered = datetime(2026, 12, 31, 10, 0, tzinfo=timezone.utc)
        deadline = delivered + timedelta(hours=24)
        self.assertEqual((deadline - delivered).total_seconds(), 86400)
        approval = dict(SAMPLES["approval"])
        approval.update({
            "delivered_at": delivered.isoformat(),
            "delivery_channel": "owner_console",
            "delivery_evidence": {"id": "delivery.receipt.1"},
            "policy_version": "0.1.0",
            "delegation_classification": "director_delegated",
            "response_deadline": deadline.isoformat(),
        })
        self.assertEqual(validate("approval", approval), [])
        approval["state"] = "blocked_owner_authorization"
        approval["delegation_classification"] = "owner_reserved"
        self.assertEqual(validate("approval", approval), [])

    def test_no_spend_is_a_policy_denial_without_owner_authorization(self):
        decision = dict(SAMPLES["policy-decision"])
        decision.update({
            "action": "billing.create_charge",
            "effect": "deny",
            "reason_codes": ["owner_authorization_missing"],
        })
        self.assertEqual(validate("policy-decision", decision), [])

    def test_unknown_egress_fails_closed(self):
        decision = dict(SAMPLES["egress-decision"])
        decision.update({
            "payload_classification": "restricted",
            "effect": "deny",
            "reason_codes": ["classification_or_policy_unknown"],
        })
        self.assertEqual(validate("egress-decision", decision), [])



def evaluate_egress(policy: dict, request: dict) -> tuple[str, str]:
    """Pure reference evaluator for the v1 egress matrix; not a runtime guard."""
    classification = request.get("payload_classification")
    destination_type = request.get("destination_type")
    if classification not in {"public", "internal", "confidential", "restricted"}:
        return "deny", "unknown_classification"
    if destination_type not in policy.get("destination_types", []):
        return "deny", "unknown_destination"
    if not request.get("purpose"):
        return "deny", "unknown_purpose"
    if classification == "restricted":
        return "deny", "restricted_data_prohibited"
    rules = {rule["classification"]: rule for rule in policy.get("rules", [])}
    rule = rules.get(classification)
    if not rule:
        return "deny", "missing_classification_rule"
    checks = {
        "destination_is_registered": request.get("destination_registered") is True,
        "purpose_is_allowlisted": request.get("purpose_allowlisted") is True,
        "payload_is_minimized": request.get("minimized") is True,
        "policy_decision_is_current": request.get("policy_current") is True,
        "audit_event_is_recorded": request.get("audit_ready") is True,
        "explicit_destination_and_purpose_rule_exists": request.get("explicit_destination_purpose_rule") is True,
        "explicit_recipient_and_purpose_authorization_exists": request.get("recipient_purpose_authorized") is True,
        "required_owner_or_delegate_approval_is_valid": request.get("approval_valid") is True,
    }
    for condition in rule.get("allow_conditions", []):
        if not checks.get(condition, False):
            return "deny", f"condition_failed:{condition}"
    if classification == "confidential" and request.get("owner_reserved") is True:
        if request.get("owner_approval_valid") is not True:
            return "deny", "owner_authorization_missing"
    return "allow", "egress_conditions_satisfied"


def evaluate_action(policy: dict, request: dict) -> tuple[str, str]:
    """Pure reference evaluator for high-level action families."""
    family = request.get("action_family")
    rules = {rule["action_family"]: rule for rule in policy.get("rules", [])}
    rule = rules.get(family)
    if not rule:
        return "deny", "unknown_action"
    if request.get("policy_current") is not True:
        return "deny", "policy_unavailable_or_stale"
    if request.get("authenticated") is not True or request.get("scope_valid") is not True:
        return "deny", "identity_or_scope_invalid"
    if family == "new_spend_or_billable_usage":
        auth = request.get("owner_authorization", {})
        required = ("provider", "product", "purpose", "ceiling", "valid_from", "valid_until")
        if not isinstance(auth, dict) or any(not auth.get(key) for key in required):
            return "deny", "owner_authorization_missing_or_incomplete"
        if request.get("authorization_current") is not True or request.get("within_ceiling") is not True:
            return "deny", "owner_authorization_invalid_or_exceeded"
        return "allow", "exact_owner_authorization_verified"
    if family in {"legal_commitment", "irreversible_high_impact_change", "change_owner_authority_or_security_policy"}:
        if request.get("explicit_owner_authorization") is not True:
            return "deny", "explicit_owner_authorization_missing"
        return "require_approval", "owner_authorization_requires_broker_revalidation"
    if family == "read_existing_resource":
        if request.get("resource_read_permission") is True:
            return "allow", "scoped_read_permitted"
        return "deny", "read_permission_missing"
    if family == "mutate_existing_resource":
        if request.get("single_write_owner") is not True or request.get("recovery_plan") is not True:
            return "deny", "write_ownership_or_recovery_missing"
        if request.get("approval_valid") is not True and request.get("delegated_authority_valid") is not True:
            return "require_approval", "approval_or_delegation_required"
        return "allow", "mutation_gate_satisfied"
    if family == "external_data_egress":
        return "require_approval", "evaluate_egress_matrix"
    return "deny", "unsupported_action_family"


def valid_24h_delegation(approval: dict) -> bool:
    """Require verifiable delivery and an exact 24-hour deadline."""
    if approval.get("delegation_classification") != "director_delegated":
        return False
    if not approval.get("delivered_at") or not approval.get("delivery_evidence", {}).get("id"):
        return False
    try:
        delivered = datetime.fromisoformat(approval["delivered_at"].replace("Z", "+00:00"))
        deadline = datetime.fromisoformat(approval["response_deadline"].replace("Z", "+00:00"))
    except (KeyError, TypeError, ValueError):
        return False
    if delivered.tzinfo is None or deadline.tzinfo is None:
        return False
    return deadline - delivered == timedelta(hours=24)


class PolicyConformanceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.egress = json.loads((ROOT / "policies" / "v1" / "egress-matrix.json").read_text())
        cls.action = json.loads((ROOT / "policies" / "v1" / "action-policy.json").read_text())

    def test_egress_public_requires_every_gate(self):
        request = {
            "payload_classification": "public", "destination_type": "ai_provider",
            "purpose": "public documentation research", "destination_registered": True,
            "purpose_allowlisted": True, "minimized": True, "policy_current": True,
            "audit_ready": True,
        }
        self.assertEqual(evaluate_egress(self.egress, request)[0], "allow")
        for field in ("destination_registered", "purpose_allowlisted", "minimized", "policy_current", "audit_ready"):
            broken = dict(request)
            broken[field] = False
            self.assertEqual(evaluate_egress(self.egress, broken)[0], "deny", field)

    def test_egress_unknown_and_restricted_always_deny(self):
        base = {"destination_type": "ai_provider", "purpose": "test", "minimized": True}
        for classification in ("unknown", "restricted"):
            request = dict(base, payload_classification=classification)
            self.assertEqual(evaluate_egress(self.egress, request)[0], "deny")
        request = dict(base, payload_classification="public", destination_type="unknown")
        self.assertEqual(evaluate_egress(self.egress, request)[0], "deny")

    def test_egress_internal_and_confidential_require_explicit_gates(self):
        internal = {
            "payload_classification": "internal", "destination_type": "website", "purpose": "approved",
            "explicit_destination_purpose_rule": True, "minimized": True,
            "policy_current": True, "audit_ready": True,
        }
        self.assertEqual(evaluate_egress(self.egress, internal)[0], "allow")
        confidential = {
            "payload_classification": "confidential", "destination_type": "ai_provider", "purpose": "approved",
            "recipient_purpose_authorized": True, "minimized": True, "approval_valid": True,
            "policy_current": True, "audit_ready": True,
        }
        self.assertEqual(evaluate_egress(self.egress, confidential)[0], "allow")
        confidential["owner_reserved"] = True
        self.assertEqual(evaluate_egress(self.egress, confidential)[0], "deny")
        confidential["owner_approval_valid"] = True
        self.assertEqual(evaluate_egress(self.egress, confidential)[0], "allow")

    def test_new_spend_requires_exact_owner_authorization(self):
        request = {"action_family": "new_spend_or_billable_usage", "authenticated": True, "scope_valid": True, "policy_current": True}
        self.assertEqual(evaluate_action(self.action, request)[0], "deny")
        request["owner_authorization"] = {
            "provider": "provider-x", "product": "api", "purpose": "approved task",
            "ceiling": "10 USD", "valid_from": "2026-12-31T00:00:00Z", "valid_until": "2027-01-01T00:00:00Z",
        }
        request["authorization_current"] = True
        request["within_ceiling"] = True
        self.assertEqual(evaluate_action(self.action, request)[0], "allow")
        request["within_ceiling"] = False
        self.assertEqual(evaluate_action(self.action, request)[0], "deny")

    def test_reserved_actions_and_unknown_actions_fail_closed(self):
        base = {"authenticated": True, "scope_valid": True, "policy_current": True}
        for family in ("legal_commitment", "irreversible_high_impact_change", "change_owner_authority_or_security_policy"):
            self.assertEqual(evaluate_action(self.action, dict(base, action_family=family))[0], "deny")
            self.assertEqual(evaluate_action(self.action, dict(base, action_family=family, explicit_owner_authorization=True))[0], "require_approval")
        self.assertEqual(evaluate_action(self.action, dict(base, action_family="invented.action"))[0], "deny")

    def test_mutation_requires_single_writer_and_recovery(self):
        request = {"action_family": "mutate_existing_resource", "authenticated": True, "scope_valid": True, "policy_current": True}
        self.assertEqual(evaluate_action(self.action, request)[0], "deny")
        request.update({"single_write_owner": True, "recovery_plan": True})
        self.assertEqual(evaluate_action(self.action, request)[0], "require_approval")
        request["delegated_authority_valid"] = True
        self.assertEqual(evaluate_action(self.action, request)[0], "allow")

    def test_24h_requires_delivery_proof_and_exact_deadline(self):
        approval = {
            "delegation_classification": "director_delegated",
            "delivered_at": "2026-12-31T10:00:00Z",
            "delivery_evidence": {"id": "receipt.1"},
            "response_deadline": "2027-01-01T10:00:00Z",
        }
        self.assertTrue(valid_24h_delegation(approval))
        approval["response_deadline"] = "2027-01-01T09:59:59Z"
        self.assertFalse(valid_24h_delegation(approval))
        approval["response_deadline"] = "2027-01-01T10:00:00Z"
        approval["delivery_evidence"] = {}
        self.assertFalse(valid_24h_delegation(approval))
        approval["delivery_evidence"] = {"id": "receipt.1"}
        approval["delegation_classification"] = "owner_reserved"
        self.assertFalse(valid_24h_delegation(approval))



if __name__ == "__main__":
    unittest.main(verbosity=2)
