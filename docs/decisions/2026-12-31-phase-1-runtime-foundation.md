# Phase 1 Runtime Foundation: first implementation slice

**Status:** Implemented as source and local conformance tests; not deployed and not production-qualified.

## Delivered

- Cloudflare Worker-compatible ES modules with a strict JSON HTTP boundary.
- HMAC-SHA256 bootstrap bearer-token verification, duplicate-key rejection in signed claims, strict claim shape/uniqueness checks, audience/issuer/expiry checks, project-scoped principal construction, and D1-backed token revocation lookup.
- Server-side action policy for scoped reads and guarded mutations. Owner-reserved spend, legal, irreversible high-impact, and policy-authority changes remain denied.
- Mutation gates require authenticated write permission, an organization/project/resource-scoped single-writer lease ID and fencing token, recovery plan, and either an exact-request approval or a signed delegated action.
- Egress composition derives classification from D1 artifact metadata. Caller-supplied classification and minimization booleans are ignored. Egress requires an exact registered destination, allowlisted purpose, a minimization review bound to the same organization/project and payload digest, project-scope-compatible artifact metadata, and applicable grants. Restricted data always denies.
- Active CAO holds are checked from D1 before mutation authorization.
- Policy decisions are written to an audit table. If the policy dependency or audit write fails, the runtime denies with a service error rather than returning an allow.
- D1 migration establishes revocation, artifact, destination, purpose, minimization-review, grant, approval, write-lease, CAO-hold, permit, and audit tables.
- Node-native tests require no third-party package.

## Important limits

- This is a runtime foundation slice, not a complete broker. No permit issuance/consumption endpoint or external execution adapter is exposed.
- HMAC bearer tokens are a bootstrap internal service-token profile. There is no token issuer, Google OIDC login, key rotation service, asymmetric signature profile, or distributed revocation propagation yet.
- D1 rows are trusted only when written by future authenticated control workflows. No administrative mutation endpoint is exposed.
- Trusted minimization review is a required prerequisite, but the minimizer and its identity/attestation workflow are not implemented.
- CAO hold reads are implemented; independent CAO finding intake/release workflow is not.
- No D1 database, Worker, secret, domain, or paid resource has been provisioned. No production deployment is claimed.

## Runtime acceptance gates still open

1. Independent security review of token profile, canonical request digest, policy composition and D1 query semantics.
2. Cryptographic key rotation and token issuance/revocation lifecycle.
3. Trusted artifact classification and minimizer attestation provenance.
4. Authenticated administrative workflows for grants, approvals, leases, destinations and CAO holds.
5. Atomic permit issue/consume, nonce replay prevention and idempotent broker execution.
6. Real integration tests against D1/Workers runtime and adversarial concurrency tests.
7. Operational evidence, backup/restore, monitoring, and an Owner-authorized deployment.
