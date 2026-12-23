import test from "node:test";
import assert from "node:assert/strict";
import { builtInFitnessHabits, workoutSchedule, postureSchedule, isUnusedLegacyRoutine, findRoutineByName } from "./builtInFitnessHabits.js";
import { builtInFitnessHabits as legacy } from "./legacyFitnessHabits.js";
import { readExercise, exerciseLabel } from "./exerciseHabit.js";

test("existing routine names are matched without case or surrounding spaces", () => {
  const habit = { id: "existing", name: " workout " };
  assert.equal(findRoutineByName([habit], "Workout"), habit);
  assert.equal(findRoutineByName([habit], "Posture"), undefined);
});

test("four strength days and three separate posture days", () => {
  const [workout, posture] = builtInFitnessHabits();
  assert.deepEqual(workout.scheduleDays, [1, 2, 4, 6]);
  assert.deepEqual(posture.scheduleDays, [3, 5, 0]);
  assert.equal(Object.values(workoutSchedule).filter(Boolean).length, 4);
  assert.equal(Object.values(postureSchedule).filter(Boolean).length, 3);
  assert.equal(workout.subtasks.length, 20);
  assert.equal(posture.subtasks.length, 15);
  for (const habit of [workout, posture]) for (const sub of habit.subtasks) {
    const e = readExercise(sub.description);
    assert.ok(e.sets > 0 && (e.mode === "time" ? e.seconds > 0 : e.reps > 0));
    assert.equal(e.rest, 30);
    assert.ok(habit.scheduleDays.includes(sub.scheduleDays[0]));
  }
  assert.match(exerciseLabel(readExercise(workout.subtasks[6].description)), /each side/);
});

test("legacy upgrade protects edits and recorded progress", () => {
  const old = legacy()[0];
  assert.equal(isUnusedLegacyRoutine(old), true);
  assert.equal(isUnusedLegacyRoutine({ ...old, subtasks: old.subtasks.slice(1) }), false);
  assert.equal(isUnusedLegacyRoutine({ ...old, completions: { "2026-01-01": true } }), false);
  const changed = structuredClone(old);
  changed.subtasks[0].completions = { "2026-01-01": false };
  assert.equal(isUnusedLegacyRoutine(changed), false);
});
