import test from "node:test";
import assert from "node:assert/strict";
import { currentHabitStreak } from "./habitSchedule.js";

test("streak counts every calendar day across a spring DST transition", () => {
  const previousTimezone = process.env.TZ;
  process.env.TZ = "America/New_York";
  try {
    const habits = [{ schedule: "Daily", startDate: "2026-03-07", completions: {
      "2026-03-07": true, "2026-03-08": true, "2026-03-09": true,
    } }];
    assert.equal(currentHabitStreak(habits, "2026-03-09"), 3);
  } finally {
    if (previousTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = previousTimezone;
  }
});
