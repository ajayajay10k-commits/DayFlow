import test from "node:test";
import assert from "node:assert/strict";
import { rewardCatalog, shiftRewardDate, loginStreak, levelFor } from "./services/rewardRules.js";

test("reward levels use lifetime earnings and catalog prices are positive", () => {
  assert.equal(levelFor(0).name, "Beginner");
  assert.equal(levelFor(200).name, "Explorer");
  assert.equal(levelFor(3000).name, "DayFlow Legend");
  assert.equal(levelFor(3000).next, null);
  assert.equal(new Set(rewardCatalog.map(item => item.id)).size, rewardCatalog.length);
  assert.ok(rewardCatalog.every(item => item.cost > 0));
});

test("login streaks handle month boundaries, duplicates and missed days", () => {
  assert.equal(shiftRewardDate("2026-03-01", -1), "2026-02-28");
  assert.equal(loginStreak(["2026-02-28", "2026-03-01", "2026-03-01"], "2026-03-01"), 2);
  assert.equal(loginStreak(["2026-02-27", "2026-03-01"], "2026-03-01"), 1);
  assert.equal(loginStreak(["2026-02-28"], "2026-03-01"), 1);
});
