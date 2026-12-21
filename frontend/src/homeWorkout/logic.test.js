import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mergeWorkspace, weekDays, streaks, shiftDay, recommended, filterPrograms,
  newDraft, expandEntries, markSetComplete, jumpExercise, workoutSeconds, displayWeight, toKg } from "./logic.js";

const catalog=JSON.parse(readFileSync(new URL("./catalog.json",import.meta.url),"utf8").replace(/^\uFEFF/,""));
const programs=catalog.filter(x=>x.kind==="program");
const exercises=catalog.filter(x=>x.kind==="exercise");

test("catalog references and challenge days resolve",()=>{
  assert.equal(new Set(catalog.map(x=>x.id)).size,catalog.length);
  const exerciseIds=new Set(exercises.map(x=>x.id)),programIds=new Set(programs.map(x=>x.id));
  for(const p of programs) {
    assert.ok(p.entries.length>0,p.id);
    for(const e of p.entries) {
      assert.ok(exerciseIds.has(e.exerciseId),p.id);
      assert.ok(e.sets>=1&&e.seconds>0&&e.rest>=0,p.id);
    }
  }
  for(const c of catalog.filter(x=>x.kind==="challenge")) {
    assert.equal(c.programIds.length,28,c.id);
    assert.ok(c.programIds.every(id=>programIds.has(id)),c.id);
  }
});
test("weekly dates and streaks handle missing days",()=>{
  assert.deepEqual(weekDays("2026-12-23"),["2026-12-21","2026-12-22","2026-12-23","2026-12-24","2026-12-25","2026-12-26","2026-12-27"]);
  assert.equal(shiftDay("2026-12-31",1),"2027-01-01");
  assert.deepEqual(streaks([{dayKey:"2026-12-20"},{dayKey:"2026-12-22"},{dayKey:"2026-12-23"}],"2026-12-24"),{current:2,best:2});
});
test("recommendations cover goals and honor excluded exercises",()=>{
  const {settings}=mergeWorkspace();
  const picks=recommended(programs,settings);
  assert.equal(picks.length,5);
  assert.equal(new Set(picks.map(p=>p.goal)).size,5);
  const excluded=[picks[0].entries[0].exerciseId];
  assert.ok(recommended(programs,{...settings,excluded}).every(p=>p.entries.every(e=>!excluded.includes(e.exerciseId))));
  assert.ok(filterPrograms(programs,{category:"Chest",level:"Beginner"}).every(p=>p.category==="Chest"&&p.level==="Beginner"));
});
test("drafts retain exercise definitions and track sets",()=>{
  const draft=newDraft(programs[0],null,{rest:20},catalog);
  const sets=expandEntries(draft.entries,draft.exercises);
  assert.ok(sets.length>0);
  assert.equal(workoutSeconds(draft.entries),draft.entries.reduce((n,e)=>n+e.sets*(e.seconds+20),0)-20);
  let p=markSetComplete(draft,sets,true);
  assert.ok(p.done.includes(0));
  if(sets.some(s=>s.exerciseIndex===1)) {
    p=jumpExercise(p,sets,1);
    assert.equal(sets[p.index].exerciseIndex,1);
    p=jumpExercise(p,sets,-1);
    assert.equal(sets[p.index].exerciseIndex,0);
    assert.deepEqual(p.done,[]);
  }
});
test("weight conversion and workspace defaults",()=>{
  assert.ok(Math.abs(toKg(displayWeight(72,"lb"),"lb")-72)<0.00001);
  assert.deepEqual(mergeWorkspace({settings:{excluded:null},customWorkouts:null}).settings.excluded,[]);
});
