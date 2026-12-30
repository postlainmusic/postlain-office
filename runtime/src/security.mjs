import { assertNoDuplicateJsonKeys } from "./json.mjs";

const encoder = new TextEncoder();

function decodeBase64Url(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("invalid_token_encoding");
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function encodeBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export async function verifyBearer(request, env, nowSeconds = Math.floor(Date.now() / 1000)) {
  const header = request.headers.get("authorization") || "";
  const match = /^Bearer ([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(header);
  if (!match || typeof env.AUTH_HMAC_SECRET !== "string" || encoder.encode(env.AUTH_HMAC_SECRET).length < 32) {
    throw new Error("authentication_required");
  }

  let claims;
  try {
    const payload = new TextDecoder().decode(decodeBase64Url(match[1]));
    assertNoDuplicateJsonKeys(payload);
    claims = JSON.parse(payload);
  } catch {
    throw new Error("invalid_token_payload");
  }

  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(env.AUTH_HMAC_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]
  );
  const valid = await crypto.subtle.verify("HMAC", key, decodeBase64Url(match[2]), encoder.encode(match[1]));
  if (!valid) throw new Error("invalid_token_signature");
  if (claims.iss !== "postlain-office" || claims.aud !== "postlain-office-runtime") throw new Error("invalid_token_audience");
  if (!Number.isInteger(claims.exp) || claims.exp <= nowSeconds) throw new Error("token_expired");
  if (claims.nbf !== undefined && (!Number.isInteger(claims.nbf) || claims.nbf > nowSeconds)) throw new Error("token_not_yet_valid");
  if (typeof claims.sub !== "string" || claims.sub.length < 1 || !["human", "agent", "service"].includes(claims.type) ||
      typeof claims.org !== "string" || claims.org.length < 1 || !Array.isArray(claims.projects) ||
      !claims.projects.every((value) => typeof value === "string" && value.length > 0) ||
      new Set(claims.projects).size !== claims.projects.length || !Array.isArray(claims.permissions) ||
      !claims.permissions.every((value) => typeof value === "string" && value.length > 0) ||
      new Set(claims.permissions).size !== claims.permissions.length ||
      typeof claims.jti !== "string" || claims.jti.length < 1 ||
      (claims.delegated_actions !== undefined && (!Array.isArray(claims.delegated_actions) || !claims.delegated_actions.every((value) => typeof value === "string" && value.length > 0) || new Set(claims.delegated_actions).size !== claims.delegated_actions.length))) {
    throw new Error("invalid_token_claims");
  }
  return Object.freeze({
    id: claims.sub,
    type: claims.type,
    role: typeof claims.role === "string" ? claims.role : undefined,
    organizationId: claims.org,
    projects: claims.projects,
    permissions: claims.permissions,
    delegatedActions: claims.delegated_actions || [],
    tokenId: claims.jti,
  });
}
