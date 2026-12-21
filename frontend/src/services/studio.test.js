import test from "node:test";
import assert from "node:assert/strict";
import { makePlan, exercises } from "./fitness.js";
import { suggestIcon, suggestDescription, progressStats, recentDays } from "./studio.js";

test("weekly plans use known bodyweight movements and respect duration bounds", () => {
  const profile={age:30,height:175,level:"Beginner",minutes:15};
  for(let day=0;day<7;day++) {
    const plan=makePlan(profile,day);
    assert.ok(plan.length>0);
    assert.ok(plan.every(e=>exercises.some(x=>x.id===e.id)));
    const seconds=plan.reduce((n,e)=>n+e.seconds+15,0);
    assert.ok(seconds>=900 && seconds<960);
  }
});
test("gentler plans avoid selected higher-demand movements", () => {
  const plan=makePlan({age:70,level:"Advanced",minutes:10},0);
  assert.ok(plan.every(e=>!["pushup","lunge"].includes(e.id)));
});
test("habit suggestions and reports handle empty histories", () => {
  assert.equal(suggestIcon("Drink water"),"💧");
  assert.ok(suggestDescription("Read","Education").includes("read"));
  assert.deepEqual(progressStats([]),{days:{},total:0});
  assert.deepEqual(recentDays("2026-01-01",2),["2025-12-31","2026-01-01"]);
});
