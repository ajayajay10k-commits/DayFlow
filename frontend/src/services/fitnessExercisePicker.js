import catalog from "./exerciseCatalog.json" with { type: "json" };
import { exercises } from "./fitness.js";

export const fitnessKeywords=[
  "workout","workouts","work out","exercise","exercises","fitness","gym","training","strength training",
  "resistance training","bodybuilding","calisthenics","bodyweight","functional training","hiit","cardio",
  "aerobics","endurance","conditioning","cross training","circuit training","posture","postural",
  "body alignment","spinal alignment","mobility","flexibility","stretch","stretching","balance",
  "stability","yoga","pilates","recovery","warm up","cooldown","cool down",
  "chest","back","shoulders","shoulder","arms","arm","biceps","triceps","forearms","forearm",
  "abs","core","waist","hips","hip","glutes","glute","butt","legs","leg","quads","hamstrings",
  "calves","calf","neck","pelvic floor","kegel",
  "push up","push ups","pull up","pull ups","chin up","chin ups","squat","squats","lunge","lunges",
  "plank","planks","crunch","crunches","sit up","sit ups","burpee","burpees","jumping jacks",
  "mountain climbers","glute bridge","hip hinge","bird dog","dead bug","wall slides","wall angels",
  "superman","calf raises","arm raises","shoulder rolls","cat cow","cobra stretch","childs pose"
];
export function searchWords(value) {
  return String(value||"").toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
}
export function isFitnessExerciseHabit(name,category) {
  if(String(category).trim().toLowerCase()!=="fitness")return false;
  const text=" "+searchWords(name)+" ";
  return fitnessKeywords.some(word=>text.includes(" "+searchWords(word)+" "));
}
export function exerciseNameKey(name) {
  const words=searchWords(name).split(" ");
  if(words.at(-1)?.endsWith("s")&&!words.at(-1).endsWith("ss"))words[words.length-1]=words.at(-1).slice(0,-1);
  return words.join(" ");
}
const items=[...catalog];
const known=new Set(items.map(e=>exerciseNameKey(e.name)));
for(const e of exercises) {
  const key=exerciseNameKey(e.name);
  if(!known.has(key)){items.push({...e,areas:e.area.split(" · ")});known.add(key);}
}
export const fitnessExerciseCatalog=items;
export const fitnessAreas=[...new Set(items.flatMap(e=>e.areas))].sort();
export function findFitnessExercise(name) {
  return items.find(e=>exerciseNameKey(e.name)===exerciseNameKey(name));
}
export function filterFitnessExercises(query="",area="All") {
  const q=searchWords(query);
  return items.filter(e=>(area==="All"||e.areas.includes(area))&&
    (!q||searchWords([e.name,...e.areas].join(" ")).includes(q)));
}
