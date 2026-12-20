import test from "node:test";
import assert from "node:assert/strict";
import { connectDatabase, isDatabaseUnavailable } from "./config/database.js";

test("startup retries temporary database failures", async () => {
  let attempts = 0;
  const waits = [];
  await connectDatabase({
    async $connect() {
      attempts += 1;
      if (attempts < 3) throw Object.assign(new Error("Unavailable"), { code: "P1001" });
    },
  }, async (ms) => waits.push(ms));
  assert.equal(attempts, 3);
  assert.deepEqual(waits, [1000, 2000]);
});

test("startup stops on permanent errors and after bounded retries", async () => {
  await assert.rejects(connectDatabase({
    async $connect() { throw new Error("Invalid configuration"); },
  }, async () => {}), /Invalid configuration/);
  let attempts = 0;
  await assert.rejects(connectDatabase({
    async $connect() {
      attempts += 1;
      throw Object.assign(new Error("Unavailable"), { code: "P1001" });
    },
  }, async () => {}));
  assert.equal(attempts, 4);
  assert.equal(isDatabaseUnavailable(new Error("Engine is not yet connected.")), true);
});
