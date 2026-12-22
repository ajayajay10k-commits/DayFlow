import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { setCompletion } from "./services/completionService.js";
import { dateKeyInTimezone, parseDateOnly } from "./utils/dates.js";

test("date-only parsing and timezone boundaries", () => {
  assert.equal(parseDateOnly("2026-02-30"), null);
  const instant = new Date("2026-01-01T00:30:00Z");
  assert.equal(dateKeyInTimezone("America/Los_Angeles", instant), "2025-12-31");
  assert.equal(dateKeyInTimezone("Asia/Kolkata", instant), "2026-01-01");
});

test("retries rolled-back conflicts only, with a bounded attempt count", async () => {
  let attempts = 0;
  const client = { async $transaction() {
    attempts++;
    throw Object.assign(new Error("conflict"), { code: "P2034" });
  } };
  await assert.rejects(setCompletion({ userId: "u", habitId: "h", date: "2020-01-01", completed: true }, client));
  assert.equal(attempts, 3);
});

test("does not replay a write after connection loss", async () => {
  let attempts = 0;
  const client = { async $transaction() {
    attempts++;
    throw Object.assign(new Error("connection lost"), { code: "P1017" });
  } };
  await assert.rejects(setCompletion({ userId: "u", habitId: "h", date: "2020-01-01", completed: true }, client));
  assert.equal(attempts, 1);
});

test("completion concurrency and rollback on a dedicated MySQL test database", {
  skip: !process.env.DAYFLOW_TEST_DATABASE_URL,
  timeout: 120000,
}, async () => {
  const db = new PrismaClient({ datasourceUrl: process.env.DAYFLOW_TEST_DATABASE_URL });
  const user = await db.user.create({ data: { name: "Completion test", email: randomUUID() + "@example.invalid" } });
  try {
    const date = "2020-01-01";
    async function habit() {
      return db.habit.create({ data: { userId: user.id, name: "Test", startDate: new Date("2019-01-01T00:00:00Z") } });
    }
    const first = await habit();
    const second = await habit();
    const input = (habitId, extra = {}) => ({ userId: user.id, habitId, date, completed: true, ...extra });
    await Promise.all(Array.from({ length: 20 }, () => setCompletion(input(first.id), db)));
    assert.equal(await db.habitCompletion.count({ where: { habitId: first.id } }), 1);
    await setCompletion(input(first.id, { completed: false }), db);
    await Promise.all([setCompletion(input(first.id), db), setCompletion(input(second.id), db)]);
    const subs = await Promise.all(["A", "B"].map(name => db.subHabit.create({ data: { habitId: second.id, name } })));
    await Promise.all(Array.from({ length: 20 }, (_, i) =>
      setCompletion(input(second.id, { subHabitId: subs[i % 2].id }), db)));
    assert.equal(await db.subHabitCompletion.count({ where: { subHabitId: { in: subs.map(s => s.id) } } }), 2);
    assert.equal((await db.habitCompletion.findUnique({ where: { habitId_date: { habitId: second.id, date: new Date(date) } } })).completed, true);
    const failing = { $transaction: (fn, options) => db.$transaction(tx => fn(new Proxy(tx, {
      get(target, prop) {
        if (prop === "habitCompletion") return { upsert: async () => { throw new Error("injected failure"); } };
        return Reflect.get(target, prop);
      },
    })), options) };
    await assert.rejects(setCompletion(input(second.id, { subHabitId: subs[0].id, completed: false }), failing));
    assert.equal((await db.subHabitCompletion.findUnique({ where: { subHabitId_date: { subHabitId: subs[0].id, date: new Date(date) } } })).completed, true);
    await setCompletion(input(second.id, { subHabitId: subs[0].id, completed: false }), db);
    assert.equal((await db.habitCompletion.findUnique({ where: { habitId_date: { habitId: second.id, date: new Date(date) } } })).completed, false);
  } finally {
    await db.user.delete({ where: { id: user.id } });
    await db.$disconnect();
  }
});
