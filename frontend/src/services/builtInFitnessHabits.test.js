import test from "node:test";
import assert from "node:assert/strict";
import { builtInFitnessHabits, workoutSchedule, postureSchedule } from "./builtInFitnessHabits.js";
test("weekly workout and posture schedules are independent", () => {
  assert.deepEqual(Object.values(workoutSchedule),[5,1,null,2,3,null,4]);
  assert.deepEqual(Object.values(postureSchedule),[1,null,2,null,null,3,null]);
});
test("built-in routines carry day-specific exercise prescriptions and 30s rest", () => {
  const [workout,posture]=builtInFitnessHabits();
  assert.equal(workout.subtasks.length,35);
  assert.equal(posture.subtasks.length,19);
  assert.equal(workout.subtasks.find(x=>x.name==="Push-Ups").scheduleDays[0],0);
  assert.equal(workout.subtasks.find(x=>x.name==="Bodyweight Squats").scheduleDays[0],3);
  assert.equal(posture.subtasks.find(x=>x.name==="Chin Tucks").scheduleDays[0],2);
  assert.equal(posture.subtasks.find(x=>x.name==="Bodyweight Hip Hinge").scheduleDays[0],5);
  for(const habit of [workout,posture]) for(const subtask of habit.subtasks) {
    assert.equal(subtask.schedule,"Weekly");
    assert.ok(subtask.description.includes('"rest":30'));
  }
});
