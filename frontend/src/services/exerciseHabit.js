export const defaultExercise={mode:"reps",sets:3,reps:10,seconds:30,rest:30};
const marker="dayflow-exercise:v1:";
export function writeExercise(value) {
  return marker+JSON.stringify(normalizeExercise(value));
}
export function readExercise(description) {
  if(typeof description!=="string"||!description.startsWith(marker))return null;
  try {return normalizeExercise(JSON.parse(description.slice(marker.length)));} catch {return null;}
}
export function normalizeExercise(value={}) {
  // Accept the encoded exercise settings as well as the parsed object. This
  // keeps custom rest durations intact when older/local habit data is passed
  // directly to the exercise runner.
  if(typeof value==="string"&&value.startsWith(marker)) {
    try { value=JSON.parse(value.slice(marker.length)); } catch { value={}; }
  }
  value=value&&typeof value==="object"?value:{};
  const integer=(v,f,min,max)=>v!==null&&v!==""&&Number.isFinite(Number(v))?Math.min(max,Math.max(min,Math.round(Number(v)))):f;
  return {mode:value.mode==="time"?"time":"reps",sets:integer(value.sets,3,1,20),
    reps:integer(value.reps,10,1,200),seconds:integer(value.seconds,30,5,3600),rest:integer(value.rest,30,0,600)};
}
export function exerciseLabel(value) {
  const e=normalizeExercise(value);
  return `${e.sets} ${e.sets===1?"set":"sets"} · ${e.mode==="time"?e.seconds+" sec":e.reps+" reps"} · ${e.rest}s rest`;
}
export function exerciseHabitName(name) {
  return /\b(workouts?|work\s*out|fitness|gym|training|calisthenics|posture|postural|exercise|exercises|stretching)\b/i.test(name||"");
}
export function initialExercise(name="") {
  return {...defaultExercise,...(/plank|stretch|reach|march|hold|breath|mobility/i.test(name)?{mode:"time"}:{})};
}
export function newExerciseStep(config) {
  const e=normalizeExercise(config);
  return {set:1,phase:"work",remaining:e.mode==="time"?e.seconds:0,reps:0};
}
export function finishExerciseSet(step,config) {
  const e=normalizeExercise(config);
  if(step.phase==="rest")return {set:step.set+1,phase:"work",remaining:e.mode==="time"?e.seconds:0,reps:0};
  if(step.set>=e.sets)return {...step,phase:"complete",remaining:0};
  return e.rest?{...step,phase:"rest",remaining:e.rest}:{set:step.set+1,phase:"work",remaining:e.mode==="time"?e.seconds:0,reps:0};
}
