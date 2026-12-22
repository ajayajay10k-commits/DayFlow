import { bodyParts, exercises } from "./fitness.js";
import { initialExercise, normalizeExercise } from "./exerciseHabit.js";

export const FITNESS_DAYS=[1,3,4,6,0]; // Monday, Wednesday, Thursday, Saturday, Sunday
export const POSTURE_DAYS=[2,5,0]; // Tuesday, Friday, Sunday

// Exercises grouped by exact weekday for each planned workout session.
export const fitnessPreset=[
  ["Push-Ups",3,10,"reps",1],["Incline Push-Ups",3,12,"reps",1],["Wall Push-Ups",3,12,"reps",1],["Standing Triceps Extensions",3,12,"reps",1],["Arm Raises",3,12,"reps",1],["Shoulder Circles",2,20,"reps",1],
  ["Bodyweight Squats",3,15,"reps",3],["Reverse Lunges",3,10,"reps",3],["Glute Bridges",3,15,"reps",3],["Bodyweight Hip Hinge",3,12,"reps",3],["Standing Hip Abduction",3,12,"reps",3],["Calf Raises",3,15,"reps",3],["Side-to-Side Cossack",2,10,"reps",3],
  ["Bird Dog",3,10,"reps",4],["Prone Back Raises",3,12,"reps",4],["Prone W Raises",3,12,"reps",4],["Dead Bug",3,12,"reps",4],["Plank",3,30,"time",4],["Side Plank",2,30,"time",4],["Knee Crunches",3,12,"reps",4],
  ["Jumping Jacks",3,45,"time",6],["Step Jacks",3,45,"time",6],["March in Place",3,60,"time",6],["Plie Squats",3,15,"reps",6],["Alternating Side Bends",2,15,"reps",6],["Standing Hip Rotation",2,15,"reps",6],["Morning Reach",2,30,"time",6],
  ["Push-Ups",3,10,"reps",0],["Incline Push-Ups",3,12,"reps",0],["Wall Slides",3,12,"reps",0],["Shoulder Circles",2,20,"reps",0],["Fist Clenches",3,20,"reps",0],["Palm Lifts",3,15,"reps",0],["Forearm Plank",3,45,"time",0],
];
export const posturePreset=[
  ["Wall Slides",3,12,"reps",0],["Prone W Raises",3,12,"reps",0],["Shoulder Circles",2,20,"reps",0],["Bird Dog",3,10,"reps",0],["Morning Reach",2,30,"time",0],["Chest Openers With Rotation",2,10,"reps",0],
  ["Chin Tucks",3,12,"reps",2],["Bird Dog",3,10,"reps",2],["Dead Bug",3,12,"reps",2],["Plank",3,30,"time",2],["Prone Back Raises",3,12,"reps",2],["Wall Slides",2,12,"reps",2],
  ["Bodyweight Hip Hinge",3,12,"reps",5],["Glute Bridges",3,15,"reps",5],["Prone W Raises",3,12,"reps",5],["Wall Slides",3,12,"reps",5],["Dead Bug",3,12,"reps",5],["Side Plank",2,30,"time",5],["Morning Reach",2,30,"time",5],
];
export function createPresetSubtasks(preset,days) {
  return preset.map(([name,sets,target,mode,weekday])=>({
    name,schedule:"Weekly",scheduleDays:[weekday ?? days[0]],customDate:"",done:false,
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
