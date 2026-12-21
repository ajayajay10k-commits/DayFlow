import test from "node:test";
import assert from "node:assert/strict";
import { defaultExercise, exerciseHabitName, initialExercise, normalizeExercise, readExercise, writeExercise,
  newExerciseStep, finishExerciseSet } from "./exerciseHabit.js";
import { workoutSuggestions, addWorkoutSuggestions } from "./workoutSuggestions.js";

test("workout and posture names suggest exercises",()=>{
  assert.equal(exerciseHabitName("Morning posture"),true);
  assert.equal(exerciseHabitName("Home workout"),true);
  assert.equal(exerciseHabitName("Read books"),false);
  assert.ok(workoutSuggestions("Posture routine").includes("Bird dog"));
  const tasks=addWorkoutSuggestions([{name:"Bird dog"}],["Bird dog","Morning reach"]);
  assert.equal(tasks.length,2);
  assert.equal(tasks[1].exercise.mode,"time");
});
test("exercise settings survive storage and retain ordinary descriptions",()=>{
  const config={mode:"time",sets:4,seconds:45,reps:12,rest:20};
  assert.deepEqual(readExercise(writeExercise(config)),config);
  assert.equal(readExercise("ordinary description"),null);
  assert.equal(readExercise("dayflow-exercise:v1:invalid"),null);
  assert.equal(initialExercise("Plank").mode,"time");
  assert.equal(normalizeExercise({sets:100,rest:-1}).sets,20);
});
test("sets alternate with rest and finish without a final rest",()=>{
  const config={...defaultExercise,sets:2,rest:15};
  let step=newExerciseStep(config);
  step=finishExerciseSet(step,config);assert.equal(step.phase,"rest");assert.equal(step.remaining,15);
  step=finishExerciseSet(step,config);assert.equal(step.set,2);assert.equal(step.phase,"work");
  step=finishExerciseSet(step,config);assert.equal(step.phase,"complete");
  assert.equal(finishExerciseSet(newExerciseStep({...config,rest:0}),{...config,rest:0}).set,2);
});
