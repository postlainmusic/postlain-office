# Deployment and Operations Model

**Status:** Phase 0 target architecture, not deployment authorization.

## Operating envelope
Target is Cloudflare-first and zero-new-spend, using only existing Owner-provided entitlements. Workers are a candidate for stateless control/API and broker endpoints, D1 for transactional metadata/durable state, and R2 for object storage when needed. This is not a claim of unlimited free usage or proven production capacity. No infrastructure is created and no paid service enabled in Phase 0. Before provisioning, verify current limits, account entitlements, data location/retention, backup/restore, concurrency semantics and charge exposure. If the available envelope cannot meet a required control, queue or reduce scope, never silently upgrade.

## Environments
Local/CI uses schemas, deterministic policy tests and synthetic data. Development is isolated and has no production secrets/private memory. Staging uses production-like policies with synthetic or approved minimized data. Production requires Owner-authorized release, verified artifact, least-privilege credentials, approved data flows, monitoring and rollback.

## Source/build/release
GitHub main is source of truth. CI validates schemas, policy fixtures, tests, dependency constraints and artifacts. Production release requires reviewed commit, immutable artifact digest/provenance, environment-specific configuration and release record. Main-only remains the repo constraint. Until branch protection/rules are verified, CI pass proves test success, not prevention of unauthorized direct pushes. Production release requires passing CI and explicit release authorization.

## Rollback/recovery
Every component has versioned artifact and known-good predecessor. Release plan records health signals, abort threshold, rollback owner/steps, migration compatibility and recovery point. Schema changes use backward-compatible expand/migrate/contract. Destructive migrations require tested backup/restore. Rollback must not discard accepted data or audit evidence. Irreversible external side effects require compensation/reconciliation and explicit uncertain state; never blindly retry. Broker exposes safe stop/quarantine.

## Operational ownership
Owner: policy, reserved approvals, risk acceptance and release authorization. Director: portfolio, routine allocation and agent lifecycle within policy. Project Manager: delivery and incident coordination. Runtime owner: uptime, deployment, credentials, monitoring, backup/restore and on-call. Security owner: threat model, access, secrets and vulnerability response. CAO: independent evidence, findings, scoped holds and Owner escalation. Adapter maintainer: provider capability, callbacks, quota, failures and revocation. Before production each component needs a named accountable maintainer, escalation route, service objective, incident runbook and recovery procedure. An unstaffed role means the component is not production-ready.

## Reliability/resource controls
Bound concurrency, request size, execution time, retries, quota reservations and dead-letter handling. On exhaustion, fail safely, queue or shed low-priority work. No paid overage/fallback. Monitor availability, latency, errors, queue age, retries, policy/egress denials and entitlement/cost state.

## Provider feasibility and qualification
Supported adapter categories: official API; supported account/session integration; CLI/IDE runtime; MCP; local model/runtime. Every provider is unqualified until evidence confirms exact authentication, permitted automation, plan entitlements, quotas/reset, tools, context limits, session lifecycle, callback authenticity, revocation, data terms, region, licensing and cost. Subscription UI access is not automatically API access. Cookie/session scraping, credential sharing and policy evasion are prohibited. No adapter silently routes to billable API. Qualification needs official docs or reproducible tests and a capability matrix. Providers failing security requirements are restricted or excluded.

## Phase boundary
Defines ownership and deployment/recovery requirements only. Does not authorize infrastructure provisioning, provider connection, production deployment or new spend. These are Phase 1+ activities subject to Owner gates.
