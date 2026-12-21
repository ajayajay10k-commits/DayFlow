import test from "node:test";
import assert from "node:assert/strict";
import { acquireCompletion } from "./completionGate.js";

test("blocks duplicate habit actions while allowing different habits", () => {
  const pending = new Set();
  assert.equal(acquireCompletion(pending, "a"), true);
  assert.equal(acquireCompletion(pending, "a"), false);
  assert.equal(acquireCompletion(pending, "b"), true);
  pending.delete("a");
  assert.equal(acquireCompletion(pending, "a"), true);
});
