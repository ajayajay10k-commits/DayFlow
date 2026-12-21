import test from "node:test";
import assert from "node:assert/strict";
import { filterExercises, makeWorkoutPlan, normalizeEntries, expandWorkout, prefersGentlePlan } from "./fitness.js";
import { workoutSuggestions, addWorkoutSuggestions } from "./workoutSuggestions.js";

test("body part filters and editable prescriptions",()=>{
  assert.ok(filterExercises("Chest").some(e=>e.id==="pushup"));
  assert.ok(filterExercises("Legs").some(e=>e.id==="squat"));
  const entries=normalizeEntries([{id:"squat",sets:3,reps:15},{id:"plank",sets:2,seconds:45}]);
  const session=expandWorkout(entries);
  assert.equal(session.length,5);
  assert.equal(session[0].seconds,45);
  assert.equal(session[4].seconds,45);
  assert.equal(session[4].setNumber,2);
});
test("generated plans use height and weight and cap sensitive movements",()=>{
  const profile={age:30,height:160,weight:100,level:"Beginner",minutes:40};
  assert.equal(prefersGentlePlan(profile),true);
  const plan=makeWorkoutPlan(profile,0);
  assert.ok(plan.every(e=>!["pushup","lunge","jack","plank"].includes(e.id)));
  assert.ok(plan.every(e=>e.sets<=3));
  assert.ok(plan.filter(e=>["stretch","kegel"].includes(e.id)).every(e=>e.sets===1));
});
test("workout habit suggestions match body areas and avoid duplicate sub-habits",()=>{
  assert.deepEqual(workoutSuggestions("Read books"),[]);
  assert.deepEqual(workoutSuggestions("Chest workout"),["Push-up"]);
  assert.ok(workoutSuggestions("Leg day").includes("Bodyweight squat"));
  assert.equal(addWorkoutSuggestions([{name:"Push-up"}],["Push-up","Plank"]).length,2);
});

import { fitnessModels, modelsForPart, modelRegions, resolveModel } from "./fitnessModels.js";
test("model gallery filters and marks compatible views",()=>{
  assert.equal(fitnessModels.length,8);
  assert.ok(modelsForPart("Chest").length>=4);
  assert.ok(modelsForPart("Back").every(m=>m.view==="Back"));
  assert.ok(modelsForPart("Legs").every(m=>modelRegions(m,"Legs").length>0));
  assert.equal(resolveModel("Back","studio").view,"Back");
});
