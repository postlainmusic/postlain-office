import test from "node:test";
import assert from "node:assert/strict";
import { assertNoDuplicateJsonKeys } from "../src/worker.mjs";

test("rejects duplicate keys at every object depth", () => {
  assert.throws(() => assertNoDuplicateJsonKeys('{"action":"read","action":"write"}'), /duplicate_json_key/);
  assert.throws(() => assertNoDuplicateJsonKeys('{"outer":{"scope":1,"scope":2}}'), /duplicate_json_key/);
});

test("accepts escaped strings and distinct nested key scopes", () => {
  assert.doesNotThrow(() => assertNoDuplicateJsonKeys('{"a":"quoted \\"word\\"","nested":{"a":1},"list":[{"a":2}]}'));
});
