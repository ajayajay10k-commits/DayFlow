import test from "node:test";
import assert from "node:assert/strict";
import { createDatabaseReadiness } from "./services/databaseReadiness.js";

test("request failures trigger verification before marking the database unavailable", async () => {
  let fail = false, probes = 0;
  const readiness = createDatabaseReadiness({
    probe: async () => { probes++; if (fail) throw Error("offline"); },
    schedule: () => 1, cancel: () => {},
  });
  await readiness.start();
  readiness.markUnavailable();
  assert.equal(readiness.snapshot().state, "ready");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(probes, 2);
  fail = true;
  readiness.markUnavailable();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(readiness.snapshot().state, "unavailable");
  readiness.stop();
});
