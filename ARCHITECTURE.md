# Architecture Entry Point

POSTLAIN Office is a human-governed, provider-neutral environment for organizing and coordinating AI agents.

## System boundaries

- Office is the system of record for organization structure, task state, collaboration events, policy decisions, approvals, and artifact references.
- Provider adapters translate between provider-specific runtimes and the Office Common Agent Protocol.
- GitHub remains the source of truth for source code and versioned engineering artifacts.
- Cloudflare is the proposed hosting and infrastructure platform, subject to a reviewed deployment design.
- Provider models remain external capabilities. Office does not claim to control model internals or guarantee that orchestration removes model limitations.

## Architecture documents

- [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md)
- [Organization Model](docs/architecture/ORGANIZATION_MODEL.md)
- [Common Agent Protocol](docs/architecture/COMMON_AGENT_PROTOCOL.md)
- [Data Architecture](docs/architecture/DATA_ARCHITECTURE.md)
- [Security Model](docs/architecture/SECURITY_MODEL.md)

## Contracts

- [Agent Contract](docs/contracts/AGENT_CONTRACT.md)
- [Task Contract](docs/contracts/TASK_CONTRACT.md)
- [Memory Contract](docs/contracts/MEMORY_CONTRACT.md)
- [Approval Contract](docs/contracts/APPROVAL_CONTRACT.md)

## Quality gate

See [Acceptance Criteria](docs/quality/ACCEPTANCE_CRITERIA.md). No implementation phase may be declared complete without evidence against its relevant criteria.
