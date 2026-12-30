# Runtime Foundation v1

This is the Phase 1 runtime foundation for POSTLAIN Office. It is deliberately deny-by-default and uses a deterministic local adapter (`runtime/src/adapter.mjs`) with zero external network calls or spend.

## Current endpoints

- `GET /health`: process health only.
- `POST /v1/policy/evaluate`: validates a signed identity, checks revocation, scope, single-writer lease, CAO holds, Owner spend authorization (`IR-02`), and composed egress policy (`IR-03`).
- `POST /v1/egress/evaluate`: derives data classification from stored artifact metadata and requires a trusted minimization review, registered destination, allowlisted purpose, and applicable grants.
- `POST /v1/broker/permits`: issues a bound permit (`permit_id`, `nonce`, `request_digest`, `parameters_digest`, `idempotency_key`, `correlation_id`, `executor_id`, `credential_scope`, `policy_version`, `issued_at`, `expires_at`) persisted to D1.
- `POST /v1/broker/execute`: revalidates every binding field, rechecks revocation and active CAO holds, atomically consumes the permit (`UPDATE ... WHERE state = 'issued'`), reserves idempotency, executes via the scoped local adapter, and records an execution receipt and audit event (`IR-01 runtime`, `IR-04`).
- `POST /v1/cao/findings`: independent CAO finding intake (optional quarantine).
- `POST /v1/cao/holds`: activates a CAO hold bound to a finding and optional resource.
- `POST /v1/cao/holds/release`: releases an active hold only with an independent passing verification record.
- `POST /v1/verify`: records an independent verification result (`cao`, `qa`, or `owner` role required).

The runtime never accepts caller-supplied `authenticated`, `scope_valid`, `approval_valid`, `minimized`, `payload_classification`, or Owner-authorization booleans as authority.

## Authentication token profile (runtime foundation)

Bearer token format is `base64url(UTF-8 JSON claims).base64url(HMAC-SHA256(payload-segment))`. Claims: `iss=postlain-office`, `aud=postlain-office-runtime`, `sub`, `type`, `org`, `projects`, `permissions`, `jti`, `exp`; optional `nbf`, `role`, and `delegated_actions`. The signing key is supplied only through the Worker secret `AUTH_HMAC_SECRET`. Duplicate JSON claim keys are rejected before parsing; project and permission claims must be arrays of unique non-empty strings.

## D1 Migrations

Apply in order:
1. `runtime/migrations/0001_foundation.sql`
2. `runtime/migrations/0002_phase1_completion.sql` (additive: policy/egress decisions, spend authorizations, idempotency ledger, execution receipts, CAO findings, verification records, broker permit bindings)

## Local verification

Run `node --experimental-sqlite --test runtime/tests/*.test.mjs`. No third-party package is required; integration tests run the real SQL migrations against Node 22's built-in SQLite (`node:sqlite`).

## Explicit remaining boundaries

- Google OIDC login, key rotation, and asymmetric JWT signing require external IdP configuration and Owner authorization.
- Real external provider adapters are not connected and remain separately qualified.
- No production Cloudflare D1 database, Worker, secret, domain, or paid resource has been provisioned or deployed.
- Independent adversarial review of the Phase 1 completion commit is still required before marking Phase 1 formally accepted.
