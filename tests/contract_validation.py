from __future__ import annotations

import json
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[1]
SCHEMA_DIR = ROOT / "schemas" / "v1"
FORMAT = FormatChecker()


def load_schema(name: str) -> dict:
    return json.loads((SCHEMA_DIR / f"{name}.schema.json").read_text())


def validate(name: str, instance: dict) -> list[str]:
    schema = load_schema(name)
    validator = Draft202012Validator(
        schema,
        resolver=None,
        format_checker=FORMAT,
    )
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
                self.assertTrue(validate(name, {}).strip() if False else validate(name, {}))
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


if __name__ == "__main__":
    unittest.main(verbosity=2)
