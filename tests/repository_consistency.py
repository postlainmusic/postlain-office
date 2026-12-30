from __future__ import annotations

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class RepositoryConsistencyTests(unittest.TestCase):
    def test_relative_markdown_links_resolve(self):
        failures = []
        pattern = re.compile(r"\[[^\]]+\]\(([^)]+)\)")
        for source in ROOT.rglob("*.md"):
            if ".git" in source.parts:
                continue
            text = source.read_text(encoding="utf-8")
            for target in pattern.findall(text):
                target = target.strip()
                if not target or target.startswith(("https://", "http://", "mailto:", "#")):
                    continue
                path_part = target.split("#", 1)[0].split("?", 1)[0]
                if not path_part:
                    continue
                resolved = (source.parent / path_part).resolve()
                if not resolved.exists():
                    failures.append(f"{source.relative_to(ROOT)} -> {target}")
        self.assertEqual(failures, [], "Broken relative Markdown links:\n" + "\n".join(failures))

    def test_phase0_required_specifications_exist(self):
        required = [
            "docs/POSTLAIN_OFFICE_CONTEXT.md",
            "docs/decisions/2026-12-31-operating-policy.md",
            "docs/decisions/2026-12-31-cap-v1-protocol-decisions.md",
            "docs/contracts/CHANGE_GOVERNANCE_CONTRACT.md",
            "docs/contracts/PORTFOLIO_SCHEDULING_CONTRACT.md",
            "docs/contracts/QUALITY_ASSURANCE_CONTRACT.md",
            "docs/architecture/THREAT_MODEL.md",
            "docs/architecture/DEPLOYMENT_OPERATIONS_MODEL.md",
            "docs/architecture/PROVIDER_INTEGRATION_FEASIBILITY.md",
            "docs/governance/CAO_CHARTER.md",
            "docs/governance/DATA_RETENTION_POLICY.md",
            "docs/audits/PHASE_0_INDEPENDENT_REVIEW_PACKET.md",
            "docs/audits/PHASE_0_TRACEABILITY_MATRIX.md",
        ]
        missing = [item for item in required if not (ROOT / item).is_file()]
        self.assertEqual(missing, [])

    def test_policy_files_are_deny_by_default(self):
        import json
        for relative in ("policies/v1/action-policy.json", "policies/v1/egress-matrix.json"):
            policy = json.loads((ROOT / relative).read_text(encoding="utf-8"))
            self.assertEqual(policy.get("default_effect"), "deny", relative)


if __name__ == "__main__":
    unittest.main(verbosity=2)
