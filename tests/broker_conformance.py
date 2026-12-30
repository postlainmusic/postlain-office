from __future__ import annotations

import hashlib
import json
import unittest
from datetime import datetime, timezone
from pathlib import Path

from contract_validation import validate

ROOT = Path(__file__).resolve().parents[1]


def digest(value: object) -> str:
    encoded = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()
    return "sha256:" + hashlib.sha256(encoded).hexdigest()


def broker_check(request: dict, permit: dict, decision: dict, runtime: dict) -> tuple[bool, str]:
    """Pure reference conformance model. It does not execute or secure production actions."""
    now = datetime.fromisoformat(runtime["now"].replace("Z", "+00:00"))
    expires = datetime.fromisoformat(permit["expires_at"].replace("Z", "+00:00"))
    if permit.get("state") != "issued":
        return False, "permit_not_issued_or_replayed"
    if now >= expires:
        return False, "permit_expired"
    if permit.get("request_digest") != digest(request):
        return False, "request_digest_mismatch"
    if permit.get("request_id") != request.get("request_id"):
        return False, "request_id_mismatch"
    if permit.get("idempotency_key") != request.get("idempotency_key"):
        return False, "idempotency_key_mismatch"
    if permit.get("correlation_id") != request.get("correlation_id"):
        return False, "correlation_id_mismatch"
    if permit.get("parameters_digest") != digest(request.get("parameters")):
        return False, "parameters_digest_mismatch"
    if permit.get("principal") != request.get("principal") or permit.get("executor") != runtime.get("executor"):
        return False, "principal_or_executor_mismatch"
    if permit.get("scope") != request.get("scope"):
        return False, "scope_mismatch"
    if permit.get("action") != request.get("action") or permit.get("resource") != request.get("resource"):
        return False, "action_or_resource_mismatch"
    if permit.get("policy_version") != runtime.get("policy_version") or decision.get("policy_version") != runtime.get("policy_version"):
        return False, "stale_policy_version"
    if decision.get("effect") != "allow" or decision.get("decision_id") != permit.get("decision_id"):
        return False, "decision_not_allow_or_not_bound"
    if decision.get("principal") != request.get("principal") or decision.get("action") != request.get("action") or decision.get("resource") != request.get("resource") or decision.get("scope") != request.get("scope"):
        return False, "decision_binding_mismatch"
    if runtime.get("approval_required") and runtime.get("approval_valid") is not True:
        return False, "approval_missing_expired_or_revoked"
    if runtime.get("cao_hold") is True:
        return False, "cao_hold_active"
    if runtime.get("spend_required") and runtime.get("exact_owner_spend_authorization") is not True:
        return False, "owner_spend_authorization_missing"
    if runtime.get("preconditions_valid") is not True or runtime.get("credential_scope_valid") is not True:
        return False, "precondition_or_credential_scope_failed"
    return True, "broker_revalidation_passed"


def reserve_idempotency(key: str, ledger: dict, execution_id: str) -> tuple[str, bool]:
    """Return existing execution for a duplicate key; never create a second side effect."""
    if key in ledger:
        return ledger[key], False
    ledger[key] = execution_id
    return execution_id, True


class BrokerConformanceTests(unittest.TestCase):
    def setUp(self):
        self.principal = {"id": "agent.builder", "type": "agent", "role": "builder"}
        self.executor = {"id": "service.broker", "type": "service"}
        self.scope = {"organization_id": "postlain", "project_id": "office", "task_id": "task.7"}
        self.request = {
            "request_id": "req.7", "correlation_id": "corr.7", "principal": self.principal, "scope": self.scope,
            "action": "github.contents.update", "resource": "repo:postlain-office/main/README.md",
            "parameters": {"path": "README.md", "content_digest": "sha256:" + "a" * 64},
            "idempotency_key": "idem-key-0007",
        }
        self.decision = {
            "decision_id": "decision.7", "principal": self.principal, "scope": self.scope,
            "action": self.request["action"], "resource": self.request["resource"],
            "effect": "allow", "policy_version": "policy-v1",
        }
        self.permit = {
            "permit_id": "permit.7", "request_id": "req.7", "request_digest": digest(self.request),
            "decision_id": "decision.7", "principal": self.principal, "executor": self.executor,
            "scope": self.scope, "action": self.request["action"], "resource": self.request["resource"],
            "parameters_digest": digest(self.request["parameters"]), "policy_version": "policy-v1",
            "issued_at": "2026-12-31T10:00:00Z", "expires_at": "2026-12-31T10:05:00Z",
            "nonce": "nonce.7", "idempotency_key": "idem-key-0007",
            "credential_scope": ["github:contents:write:postlain-office:main"], "state": "issued",
            "correlation_id": "corr.7",
        }
        self.runtime = {
            "now": "2026-12-31T10:01:00Z", "executor": self.executor,
            "policy_version": "policy-v1", "approval_required": False,
            "approval_valid": False, "cao_hold": False, "spend_required": False,
            "exact_owner_spend_authorization": False, "preconditions_valid": True,
            "credential_scope_valid": True,
        }

    def check(self):
        return broker_check(self.request, self.permit, self.decision, self.runtime)

    def test_valid_exactly_bound_permit_passes_reference_gate(self):
        self.assertEqual(self.check(), (True, "broker_revalidation_passed"))

    def test_parameter_tampering_invalidates_permit_and_approval_binding(self):
        self.request["parameters"]["path"] = "different.md"
        self.assertEqual(self.check()[1], "request_digest_mismatch")

    def test_permit_idempotency_key_must_match_request(self):
        self.permit["idempotency_key"] = "different-key"
        self.assertEqual(self.check()[1], "idempotency_key_mismatch")

    def test_permit_request_and_correlation_ids_must_match(self):
        self.permit["request_id"] = "different-request"
        self.assertEqual(self.check()[1], "request_id_mismatch")
        self.permit["request_id"] = "req.7"
        self.permit["correlation_id"] = "different-correlation"
        self.assertEqual(self.check()[1], "correlation_id_mismatch")

    def test_expired_permit_is_rejected(self):
        self.runtime["now"] = "2026-12-31T10:05:00Z"
        self.assertEqual(self.check()[1], "permit_expired")

    def test_consumed_or_replayed_permit_is_rejected(self):
        self.permit["state"] = "consumed"
        self.assertEqual(self.check()[1], "permit_not_issued_or_replayed")

    def test_wrong_principal_executor_or_scope_is_rejected(self):
        self.runtime["executor"] = {"id": "service.other", "type": "service"}
        self.assertEqual(self.check()[1], "principal_or_executor_mismatch")
        self.runtime["executor"] = self.executor
        self.permit["scope"] = {"organization_id": "other-org"}
        self.assertEqual(self.check()[1], "scope_mismatch")

    def test_stale_policy_and_unbound_decision_are_rejected(self):
        self.runtime["policy_version"] = "policy-v2"
        self.assertEqual(self.check()[1], "stale_policy_version")
        self.runtime["policy_version"] = "policy-v1"
        self.decision["decision_id"] = "decision.other"
        self.assertEqual(self.check()[1], "decision_not_allow_or_not_bound")

    def test_revoked_or_missing_approval_is_rejected(self):
        self.runtime["approval_required"] = True
        self.runtime["approval_valid"] = False
        self.assertEqual(self.check()[1], "approval_missing_expired_or_revoked")

    def test_cao_hold_blocks_execution(self):
        self.runtime["cao_hold"] = True
        self.assertEqual(self.check()[1], "cao_hold_active")

    def test_spend_requires_exact_owner_authorization(self):
        self.runtime["spend_required"] = True
        self.assertEqual(self.check()[1], "owner_spend_authorization_missing")
        self.runtime["exact_owner_spend_authorization"] = True
        self.assertTrue(self.check()[0])

    def test_idempotency_returns_existing_execution_without_second_side_effect(self):
        ledger = {}
        first = reserve_idempotency("idem-key-0007", ledger, "exec.first")
        second = reserve_idempotency("idem-key-0007", ledger, "exec.second")
        self.assertEqual(first, ("exec.first", True))
        self.assertEqual(second, ("exec.first", False))
        self.assertEqual(len(ledger), 1)

    def test_schema_records_reject_missing_required_binding_fields(self):
        self.assertTrue(validate("broker-permit", {"permit_id": "p"}))
        self.assertTrue(validate("execution-receipt", {"execution_id": "e"}))
        self.assertTrue(validate("verification-record", {"verification_id": "v"}))
        self.assertTrue(validate("cao-finding", {"finding_id": "f"}))


if __name__ == "__main__":
    unittest.main(verbosity=2)
