# Runtime Foundation v1

This is the first deployable runtime slice for POSTLAIN Office. It is deliberately deny-by-default and has no provider adapter or external execution capability.

## Current endpoints

- `GET /health`: process health only.
- `POST /v1/policy/evaluate`: validates a signed service/human/agent identity, checks organization/project scope, evaluates a narrow action policy, and composes any attached egress request before returning an action decision.
- `POST /v1/egress/evaluate`: derives data classification from stored artifact metadata and requires a trusted minimization review, registered destination, allowlisted purpose and applicable grants.

The runtime never accepts caller-supplied `authenticated`, `scope_valid`, `approval_valid`, `minimized`, `payload_classification`, or Owner-authorization booleans as authority.

## Authentication token profile (runtime foundation)

Bearer token format is `base64url(UTF-8 JSON claims).base64url(HMAC-SHA256(payload-segment))`. Claims: `iss=postlain-office`, `aud=postlain-office-runtime`, `sub`, `type`, `org`, `projects`, `permissions`, `jti`, `exp`; optional `nbf`, `role`, and `delegated_actions`. The signing key is supplied only through the Worker secret `AUTH_HMAC_SECRET`, never source control or model context. Duplicate JSON claim keys are rejected before parsing; project and permission claims must be arrays of unique non-empty strings. This is a bootstrap service-token profile, not the final human Google OIDC identity integration. Key rotation, revocation registry, issuance service and asymmetric key migration are open Phase 1 gates.

## D1

Apply `migrations/0001_foundation.sql` to a D1 database before binding it as `DB`. All registry, artifact, grant, approval, lease and permit tables are deny-by-default. Write leases and minimization attestations are keyed by organization and project scope; organization-wide scope is represented by the empty project key. Rows are trusted only when written through a future authenticated administrative/control workflow; do not expose raw database writes.

## Local verification

Run `node --test runtime/tests/*.test.mjs`. No third-party package is required.

## Explicit non-capabilities

- No provider adapter, tool execution or external side effect.
- No permit issuance/consumption endpoint yet; the schema table is reserved for the atomic broker lifecycle implementation.
- No production token issuer, Google login, revocation service, CAO control plane, trusted minimizer, administrative grant workflow, or deployment.
- A successful policy response is not permission to execute an action outside a future broker.
