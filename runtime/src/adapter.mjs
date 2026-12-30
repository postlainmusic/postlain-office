/**
 * Safe deterministic local test adapter for Phase 1 execution-boundary verification.
 * Performs no network calls, incurs zero spend, and requires a consumed permit context.
 */
export function createLocalTestAdapter(options = {}) {
  const id = options.id || "local-deterministic-adapter";
  const handler = options.handler || null;

  return {
    id,
    async execute(context) {
      if (!context || typeof context.permitId !== "string" || typeof context.executionId !== "string") {
        throw new Error("missing_broker_permit_context");
      }
      if (!Array.isArray(context.credentialScope) || context.credentialScope.length === 0) {
        throw new Error("missing_credential_scope");
      }
      if (handler) {
        return handler(context);
      }
      return {
        output: {
          status: "executed_locally",
          adapter: id,
          action: context.action,
          resource: context.resource,
          idempotency_key: context.idempotencyKey,
        },
      };
    },
  };
}
