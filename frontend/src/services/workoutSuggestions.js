import { bodyParts, exercises } from "./fitness.js";
import { initialExercise } from "./exerciseHabit.js";

export function workoutSuggestions(name) {
  const text=String(name||"").toLowerCase();
  if(/\b(posture|postural)\b/i.test(text))return ["Morning reach","Bird dog","Prone W raise","Bodyweight hip hinge"];
  if(!/\b(workouts?|work\s*out|exercises?|fitness|gym|training|cardio|strength|lifting|bodybuilding|calisthenics|pilates|aerobics|yoga|stretch(?:ing)?|push\s*ups?|squats?|lunges?|planks?|sit\s*ups?|running|jogging|leg day|chest day|arm day|back day)\b/i.test(text)) return [];
  const aliases={leg:"Legs",arm:"Arms",hip:"Hips",glute:"Glutes",shoulder:"Shoulders",abs:"Core",abdominal:"Core"};
  const part=bodyParts.find(p=>text.includes(p.toLowerCase())) || Object.entries(aliases).find(([word])=>new RegExp("\\b"+word+"\\b").test(text))?.[1];
  if(part) return exercises.filter(e=>e.area.split(" · ").includes(part)).slice(0,6).map(e=>e.name);
  if(/stretch|yoga/.test(text)) return ["Morning reach","Standing hip abduction","Bird dog"];
  return ["Push-up","Standing triceps extension","Bodyweight squat","Glute bridge","Prone W raise","Arm raises","Plank","March in place"];
}
export function addWorkoutSuggestions(subtasks,names,scheduleFor=null) {
  const existing=new Set(subtasks.map(s=>(typeof s==="string"?s:s.name||"").trim().toLowerCase()));
  const added=[];
  for(const name of names) {
    const key=name.trim().toLowerCase();
    if(existing.has(key)) continue;
    existing.add(key);
    const schedule=scheduleFor?.(name,added.length)||{schedule:"Daily",scheduleDays:[]};
    added.push({name,...schedule,customDate:"",done:false,exercise:initialExercise(name)});
  }
  return [...subtasks,...added];
}
