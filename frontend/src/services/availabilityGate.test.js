import test from "node:test";
import assert from "node:assert/strict";
import { createAvailabilityGate } from "./availabilityGate.js";

test("outages allow one recovery request and ignore stale responses", () => {
  let time = 0;
  const gate = createAvailabilityGate(() => time);
  const first = gate.acquire(), stale = gate.acquire();
  gate.failure(first);
  gate.success(stale);
  assert.equal(gate.acquire(), null);
  time = 2000;
  const probe = gate.acquire();
  assert.ok(probe.probe);
  assert.equal(gate.acquire(), null);
  gate.failure(probe);
  time = 5999;
  assert.equal(gate.acquire(), null);
  time = 6000;
  gate.success(gate.acquire());
  assert.equal(gate.acquire().probe, false);
});
