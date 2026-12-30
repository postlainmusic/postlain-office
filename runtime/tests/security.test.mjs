import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { encodeBase64Url, verifyBearer } from "../src/security.mjs";

globalThis.crypto ??= webcrypto;

const encoder = new TextEncoder();
const secret = "test-secret-with-at-least-32-bytes-long";
async function token(claims, signingSecret = secret) {
  const payload = encodeBase64Url(encoder.encode(JSON.stringify(claims)));
  const key = await crypto.subtle.importKey("raw", encoder.encode(signingSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return `${payload}.${encodeBase64Url(new Uint8Array(signature))}`;
}
const claims = { iss: "postlain-office", aud: "postlain-office-runtime", sub: "agent.1", type: "agent", org: "postlain", projects: ["office"], permissions: ["resource:read"], jti: "token.1", exp: 2000000000 };

test("verifies signed identity and returns immutable trusted principal", async () => {
  const signed = await token(claims);
  const principal = await verifyBearer(new Request("https://office.test", { headers: { authorization: `Bearer ${signed}` } }), { AUTH_HMAC_SECRET: secret }, 1900000000);
  assert.equal(principal.id, "agent.1");
  assert.equal(principal.organizationId, "postlain");
  assert.equal(Object.isFrozen(principal), true);
});

test("rejects forged signature, wrong audience and expired tokens", async () => {
  const signed = await token(claims);
  await assert.rejects(() => verifyBearer(new Request("https://office.test", { headers: { authorization: `Bearer ${signed}` } }), { AUTH_HMAC_SECRET: "wrong-secret-that-is-also-long-enough-123" }, 1900000000), /invalid_token_signature/);
  const wrongAudience = await token({ ...claims, aud: "other" });
  await assert.rejects(() => verifyBearer(new Request("https://office.test", { headers: { authorization: `Bearer ${wrongAudience}` } }), { AUTH_HMAC_SECRET: secret }, 1900000000), /invalid_token_audience/);
  const expired = await token({ ...claims, exp: 100 });
  await assert.rejects(() => verifyBearer(new Request("https://office.test", { headers: { authorization: `Bearer ${expired}` } }), { AUTH_HMAC_SECRET: secret }, 1900000000), /token_expired/);
});

test("rejects undersized signing secrets", async () => {
  const signed = await token(claims);
  await assert.rejects(() => verifyBearer(new Request("https://office.test", { headers: { authorization: `Bearer ${signed}` } }), { AUTH_HMAC_SECRET: "short" }, 1900000000), /authentication_required/);
});
