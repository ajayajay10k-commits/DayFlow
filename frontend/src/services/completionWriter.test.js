import test from "node:test";
import assert from "node:assert/strict";
import { createCompletionWriter } from "./completionWriter.js";

test("rapid changes are saved in order and stale failures do not undo newer intent", async () => {
  const write = createCompletionWriter();
  const calls = [], restored = [];
  let release;
  const first = new Promise(resolve => { release = resolve; });
  const handlers = {
    save: async value => { calls.push(value); if (value) { await first; throw Error("offline"); } },
    read: async () => false, restore: value => restored.push(value),
  };
  const a = write("h:s:d", false, true, handlers);
  const b = write("h:s:d", true, false, handlers);
  release();
  await Promise.all([a,b]);
  assert.deepEqual(calls, [true,false]);
  assert.deepEqual(restored, []);
});

test("a failed final write reconciles the checkbox", async () => {
  const write = createCompletionWriter(), restored = [];
  await assert.rejects(write("h:s:d", false, true, {
    save: async () => { throw Error("offline"); },
    read: async () => false, restore: value => restored.push(value),
  }), /offline/);
  assert.deepEqual(restored, [false]);
});
