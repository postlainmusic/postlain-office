import test from "node:test";
import assert from "node:assert/strict";
import { assertNoDuplicateJsonKeys } from "../src/worker.mjs";

test("rejects duplicate keys at every object depth", () => {
  assert.throws(() => assertNoDuplicateJsonKeys('{"action":"read","action":"write"}'), /duplicate_json_key/);
  assert.throws(() => assertNoDuplicateJsonKeys('{"outer":{"scope":1,"scope":2}}'), /duplicate_json_key/);
});

test("accepts distinct nested key scopes and escaped strings", () => {
  assert.doesNotThrow(() => assertNoDuplicateJsonKeys('{"a":"plain text","nested":{"a":1},"list":[{"a":2}]}'));
  assert.doesNotThrow(() => assertNoDuplicateJsonKeys('{"a":"text with \\" escaped quote"}'));
});
