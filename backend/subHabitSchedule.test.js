import test from "node:test";
import assert from "node:assert/strict";
import { subHabitScheduleInput, isSubHabitScheduledOn } from "./utils/subHabitSchedule.js";
import { subHabitScheduledOn } from "../frontend/src/services/subHabitSchedule.js";

test("sub-habit schedules agree on due dates", () => {
  const cases = [
    [{ schedule: "Daily" }, "2026-12-21", true],
    [{ schedule: "Weekly", scheduleDays: [1, 3] }, "2026-12-21", true],
    [{ schedule: "Weekly", scheduleDays: [1, 3] }, "2026-12-22", false],
    [{ schedule: "Monthly", scheduleDays: [21] }, "2026-12-21", true],
    [{ schedule: "Monthly", scheduleDays: [21] }, "2026-12-22", false],
    [{ schedule: "Custom", customDate: "2026-12-21" }, "2026-12-21", true],
    [{ schedule: "Custom", customDate: "2026-12-21" }, "2026-12-22", false],
  ];
  for (const [input, date, expected] of cases) {
    const { data } = subHabitScheduleInput(input);
    assert.ok(data);
    assert.equal(isSubHabitScheduledOn({ ...data, enabled: true }, new Date(date + "T00:00:00Z")), expected);
    assert.equal(subHabitScheduledOn({ ...data, customDate: data.customDate?.toISOString() }, date), expected);
  }
});

test("sub-habit schedule validation and legacy dates", () => {
  assert.ok(subHabitScheduleInput({ schedule: "Weekly", scheduleDays: [] }).error);
  assert.ok(subHabitScheduleInput({ schedule: "Monthly", scheduleDays: [32] }).error);
  assert.ok(subHabitScheduleInput({ schedule: "Custom" }).error);
  assert.ok(subHabitScheduleInput({ customDate: "2026-02-30" }).error);
  assert.equal(subHabitScheduleInput({ customDate: "2026-12-21" }).data.schedule, "Custom");
  assert.equal(subHabitScheduleInput({ customDate: null }, {
    schedule: "Custom", customDate: new Date("2026-12-21T00:00:00Z"),
  }).data.schedule, "Daily");
});
