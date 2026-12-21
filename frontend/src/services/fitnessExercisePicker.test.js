import test from "node:test";
import assert from "node:assert/strict";
import { isFitnessExerciseHabit, filterFitnessExercises, findFitnessExercise, fitnessExerciseCatalog } from "./fitnessExercisePicker.js";

test("exercise picker requires Fitness and a matching habit name",()=>{
  for(const name of ["Morning workout","Postural alignment","Chest day","Yoga","Push-ups","Hip mobility","Kegel"]) {
    assert.equal(isFitnessExerciseHabit(name,"Fitness"),true,name);
    assert.equal(isFitnessExerciseHabit(name,"Health"),false,name);
  }
  assert.equal(isFitnessExerciseHabit("Read a book","Fitness"),false);
});
test("exercise library supports search, body areas and name lookup",()=>{
  assert.ok(fitnessExerciseCatalog.length>=30);
  const chest=filterFitnessExercises("","Chest");
  assert.ok(chest.length>0&&chest.every(e=>e.areas.includes("Chest")));
  assert.ok(filterFitnessExercises("bird dog").some(e=>e.name==="Bird Dog"));
  assert.ok(findFitnessExercise("push ups"));
  assert.equal(filterFitnessExercises("no matching exercise 123").length,0);
});
