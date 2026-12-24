export const exercises = [
  { id:"squat", name:"Bodyweight squat", area:"Legs · Glutes", seconds:40, motion:"squat", tip:"Sit back comfortably, keep feet planted and stand tall." },
  { id:"pushup", name:"Push-up", area:"Chest · Triceps", seconds:30, motion:"pushup", tip:"Keep a straight body and lower only as far as comfortable. Use knees or a wall for support." },
  { id:"bridge", name:"Glute bridge", area:"Glutes · Hips", seconds:40, motion:"bridge", tip:"Lie on your back with knees bent and gently lift your hips." },
  { id:"lunge", name:"Reverse lunge", area:"Legs · Hips", seconds:35, motion:"lunge", tip:"Step back gently and alternate sides. Use support if needed." },
  { id:"plank", name:"Plank", area:"Core · Shoulders", seconds:25, motion:"plank", tip:"Breathe normally and keep your body aligned. Stop if form slips." },
  { id:"arms", name:"Arm raises", area:"Arms · Shoulders", seconds:35, motion:"arms", tip:"Raise arms comfortably to shoulder height and lower slowly." },
  { id:"triceps", name:"Standing triceps extension", area:"Triceps · Arms", seconds:30, motion:"triceps", tip:"Raise arms overhead and bend elbows gently. Keep shoulders relaxed." },
  { id:"stretch", name:"Morning reach", area:"Mobility · Morning", seconds:30, motion:"stretch", tip:"Reach upward gently, breathe and release without forcing the stretch." },
  { id:"hip", name:"Standing hip abduction", area:"Hips · Glutes", seconds:30, motion:"hip", tip:"Lift one leg slightly to the side, keeping your pelvis level." },
  { id:"kegel", name:"Pelvic floor relaxation & lifts", area:"Pelvic floor", seconds:30, motion:"breath", tip:"Gently lift the pelvic floor, then fully relax. Breathe normally. Stop if painful. Seek a clinician for pelvic symptoms." },
  { id:"jack", name:"Jumping jacks", area:"Cardio · Arms · Legs", seconds:30, motion:"jack", tip:"Step or hop your feet apart while raising your arms. Return gently and keep a comfortable pace." },
  { id:"march", name:"March in place", area:"Cardio · Legs", seconds:40, motion:"march", tip:"March at a comfortable pace and let your arms swing." },
  { id:"hinge", name:"Bodyweight hip hinge", area:"Glutes · Hamstrings", seconds:35, motion:"hinge", tip:"Push hips back with a soft bend in your knees, then stand." },
  { id:"bird", name:"Bird dog", area:"Back · Core · Glutes", seconds:35, motion:"bird", tip:"On hands and knees, reach one arm and the opposite leg. Return and switch sides." },
  { id:"back", name:"Prone W raise", area:"Back · Shoulders", seconds:30, motion:"back", tip:"Lie face down and gently lift your bent arms into a W. Keep your neck relaxed." }
];
export const bodyParts = ["Chest","Back","Shoulders","Arms","Triceps","Core","Glutes","Hips","Legs","Hamstrings","Mobility","Pelvic floor","Cardio"];
export const workoutDays = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
export function filterExercises(part) {
  return part === "All" ? exercises : exercises.filter(e=>e.area.split(" · ").includes(part));
}
// Height and weight provide a rough load estimate only. Experience and comfort still matter.
export function prefersGentlePlan(profile) {
  const height=Number(profile.height)/100, weight=Number(profile.weight);
  const bmi=height>0 && weight>0 ? weight/(height*height) : 0;
  return Number(profile.age)>=65 || bmi>=30;
}
export function makePlan(profile, day) {
  const rotations = [
    ["stretch","squat","pushup","bridge","plank"],
    ["stretch","march","hip","arms","kegel"],
    ["stretch","lunge","hinge","triceps","bird"],
    ["stretch","march","hip","bridge","kegel"],
    ["stretch","squat","pushup","arms","plank"],
    ["stretch","march","lunge","triceps","back"],
    ["stretch","hip","kegel"]
  ];
  const ids=rotations[day%7] || rotations[0];
  const duration=Math.min(60,Math.max(5,Number(profile.minutes)||15));
  const gentle=prefersGentlePlan(profile);
  const substitutes={pushup:"bird",lunge:"hip",jack:"march",plank:"bridge"};
  const chosen=[...new Set(ids.map(id=>gentle ? substitutes[id] || id : id))];
  const work=chosen.map(id=>exercises.find(e=>e.id===id)).filter(Boolean)
    .map(e=>({...e,seconds:gentle || profile.level==="Beginner" ? Math.min(30,e.seconds) : e.seconds}));
  const result=[];
  let elapsed=0;
  while(work.length && elapsed<duration*60) {
    const e=work[result.length%work.length]; result.push(e); elapsed+=e.seconds+15;
  }
  return result;
}
export function isTimed(id) { return ["plank","stretch","kegel","march","jack"].includes(id); }
export function prescription(id,profile={}) {
  const e=exercises.find(x=>x.id===id);
  if(!e) return null;
  const gentle=prefersGentlePlan(profile);
  return {...e,sets:gentle || profile.level==="Beginner" ? 2 : 3,
    reps:gentle || profile.level==="Beginner" ? 8 : 12,
    seconds:gentle ? Math.min(25,e.seconds) : e.seconds};
}
export function normalizeEntries(entries,profile={}) {
  if(!Array.isArray(entries)) return [];
  const seen=new Set();
  return entries.flatMap(item=>{
    const id=typeof item==="string" ? item : item?.id;
    const custom=typeof item==="object" && typeof item?.name==="string" && id?.startsWith("custom-")
      ? { id, name:item.name, area:item.area || "Full body", seconds:30, motion:"custom", tip:"Use a comfortable pace.", mode:item.mode==="time"?"time":"reps" }
      : null;
    const base=prescription(id,profile) || custom;
    if(!base || seen.has(id)) return [];
    seen.add(id);
    const clamp=(v,f,min,max)=>Number.isFinite(Number(v)) && v!=null ? Math.min(max,Math.max(min,Math.round(Number(v)))) : f;
    return [{...base,sets:clamp(item?.sets,base.sets,1,10),reps:clamp(item?.reps,base.reps,1,50),
      seconds:clamp(item?.seconds,base.seconds,10,180)}];
  });
}
export const restSeconds=30;
export function makeWorkoutPlan(profile,day) {
  const minutes=Math.min(60,Math.max(5,Number(profile.minutes)||15));
  const gentle=prefersGentlePlan(profile);
  const preferred=[...new Set(makePlan(profile,day).map(e=>e.id))];
  const extras=["bird","back","march","hinge","hip","arms","bridge","squat","triceps","plank","pushup","lunge","jack"];
  const excluded=gentle ? new Set(["pushup","lunge","jack","plank"]) : new Set();
  const ids=[...new Set([...preferred,...extras])].filter(id=>!excluded.has(id));
  const count=Math.min(ids.length,Math.max(3,Math.ceil(minutes/3)+2));
  const entries=normalizeEntries(ids.slice(0,count),profile);
  for(const e of entries) e.sets=1;
  let elapsed=entries.reduce((n,e)=>n+setDuration(e)+restSeconds,0);
  const maxSets=e=>["stretch","kegel"].includes(e.id) ? 1 : isTimed(e.id) ? 2 : gentle || profile.level==="Beginner" ? 3 : 4;
  while(elapsed<minutes*60) {
    let added=false;
    for(const e of entries) {
      if(e.sets>=maxSets(e) || elapsed>=minutes*60) continue;
      e.sets++; elapsed+=setDuration(e)+restSeconds; added=true;
    }
    if(!added) break;
  }
  return entries;
}
export function makePosturePlan(profile,day) {
  const rotation = [
    ["stretch","back","bird","bridge","hip"],
    ["stretch","bird","hip","back","bridge"],
    ["stretch","bridge","back","bird","hip"],
  ];
  const entries = normalizeEntries(rotation[day % rotation.length], profile);
  for (const entry of entries) entry.sets = 2;
  return entries;
}
export function setDuration(e) { return isTimed(e.id) || e.mode==="time" ? e.seconds : Math.max(15,e.reps*3); }
export function expandWorkout(entries) {
  return entries.flatMap(e=>Array.from({length:e.sets},(_,i)=>({...e,seconds:setDuration(e),setNumber:i+1,totalSets:e.sets})));
}

