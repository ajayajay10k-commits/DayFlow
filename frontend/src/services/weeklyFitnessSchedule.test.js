import test from "node:test";
import assert from "node:assert/strict";
import { scheduledWorkout, scheduledPosture } from "./weeklyFitnessSchedule.js";
const day = (weekday) => new Date(`2026-12-${String(20 + weekday).padStart(2,"0")}T12:00:00`);
test("workout weekday mapping matches requested schedule", () => assert.deepEqual([0,1,2,3,4,5,6].map(n=>scheduledWorkout(day(n))),[5,1,null,2,3,null,4]));
test("posture weekday mapping is independent", () => assert.deepEqual([0,1,2,3,4,5,6].map(n=>scheduledPosture(day(n))),[1,null,2,null,null,3,null]));
