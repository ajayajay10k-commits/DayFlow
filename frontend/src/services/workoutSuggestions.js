import { bodyParts, exercises } from "./fitness.js";
import { initialExercise, normalizeExercise } from "./exerciseHabit.js";

export const FITNESS_DAYS=[1,3,4,6,0]; // Monday, Wednesday, Thursday, Saturday, Sunday
export const POSTURE_DAYS=[2,5,0]; // Tuesday, Friday, Sunday

export const fitnessPreset=[
  ["Step Jacks",3,45,"time"],
  ["March in Place",3,60,"time"],
  ["Plie Squats",3,15,"reps"],
  ["Alternating Side Bends",2,15,"reps"],
  ["Standing Hip Rotation",2,15,"reps"],
  ["Morning Reach",2,30,"time"],
  ["Push-Ups",3,10,"reps"],
  ["Incline Push-Ups",3,12,"reps"],
  ["Wall Slides",3,12,"reps"],
  ["Shoulder Circles",2,20,"reps"],
  ["Fist Clenches",3,20,"reps"],
  ["Palm Lifts",3,15,"reps"],
  ["Forearm Plank",3,45,"time"],
];
export const posturePreset=[
  ["Bodyweight Hip Hinge",3,12,"reps"],
  ["Glute Bridges",3,15,"reps"],
  ["Prone W Raises",3,12,"reps"],
  ["Wall Slides",3,12,"reps"],
  ["Dead Bug",3,12,"reps"],
  ["Side Plank",2,30,"time"],
];

export function createPresetSubtasks(preset,days) {
  // Split exercises into separate numbered workout sessions instead of showing
  // every exercise on every workout day. Distribute sessions evenly by order.
  return preset.map(([name,sets,target,mode],index)=>({
    name,schedule:"Weekly",scheduleDays:[days[Math.min(days.length-1,Math.floor(index*days.length/preset.length))]],customDate:"",done:false,
    exercise:normalizeExercise({mode,sets,reps:target,seconds:target,rest:30}),
  }));
}
export function workoutSuggestions(name) {
  const text=String(name||"").toLowerCase();
  if(/\b(posture|postural)\b/i.test(text))return posturePreset.map(x=>x[0]);
  if(!/\b(workouts?|work\s*out|exercises?|fitness|gym|training|cardio|strength|lifting|bodybuilding|calisthenics|pilates|aerobics|yoga|stretch(?:ing)?|push\s*ups?|squats?|lunges?|planks?|sit\s*ups?|running|jogging|leg day|chest day|arm day|back day)\b/i.test(text)) return [];
  const aliases={leg:"Legs",arm:"Arms",hip:"Hips",glute:"Glutes",shoulder:"Shoulders",abs:"Core",abdominal:"Core"};
  const part=bodyParts.find(p=>text.includes(p.toLowerCase())) || Object.entries(aliases).find(([word])=>new RegExp("\\b"+word+"\\b").test(text))?.[1];
  if(part) return exercises.filter(e=>e.area.split(" · ").includes(part)).slice(0,6).map(e=>e.name);
  if(/stretch|yoga/.test(text)) return ["Morning reach","Standing hip abduction","Bird dog"];
  return fitnessPreset.map(x=>x[0]);
}
export function addWorkoutSuggestions(subtasks,names) {
  const existing=new Set(subtasks.map(s=>(typeof s==="string"?s:s.name||"").trim().toLowerCase()));
  const added=[];
  for(const name of names) {
    const key=name.trim().toLowerCase();
    if(existing.has(key)) continue;
    existing.add(key);
    const preset=fitnessPreset.find(item=>item[0].toLowerCase()===key);
    const posture=posturePreset.find(item=>item[0].toLowerCase()===key);
    const item=preset||posture;
    added.push({name,schedule:"Daily",scheduleDays:[],customDate:"",done:false,
      exercise:item?normalizeExercise({mode:item[3],sets:item[1],reps:item[2],seconds:item[2],rest:30}):initialExercise(name)});
  }
  return [...subtasks,...added];
}
