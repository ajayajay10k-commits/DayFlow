export const defaultSettings={weeklyGoal:3,rest:30,sound:false,voice:false,reminders:false,reminderTime:"08:00",level:"Beginner",units:"kg",goal:"Full Body",excluded:[]};
export const initialWorkspace={settings:defaultSettings,customWorkouts:[],challenges:{},draft:null,profile:{weight:70}};
export function mergeWorkspace(data={}) {
  const settings={...defaultSettings,...data?.settings};
  if(!Array.isArray(settings.excluded))settings.excluded=[];
  return {...initialWorkspace,...data,settings,profile:{...initialWorkspace.profile,...data?.profile},
    customWorkouts:Array.isArray(data?.customWorkouts)?data.customWorkouts:[],
    challenges:data?.challenges&&typeof data.challenges==="object"?data.challenges:{}};
}
export function localDay(date=new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}
export function shiftDay(key,amount) {
  const d=new Date(key+"T12:00:00");d.setDate(d.getDate()+amount);return localDay(d);
}
export function weekDays(today=localDay()) {
  const d=new Date(today+"T12:00:00");return Array.from({length:7},(_,i)=>shiftDay(today,i-(d.getDay()+6)%7));
}
export function streaks(sessions,today=localDay()) {
  const days=new Set(sessions.map(s=>s.dayKey));
  const sorted=[...days].sort();
  let best=0,run=0,previous=null;
  for(const d of sorted) {run=previous && shiftDay(previous,1)===d?run+1:1;best=Math.max(best,run);previous=d;}
  let current=0,d=days.has(today)?today:shiftDay(today,-1);
  while(days.has(d)){current++;d=shiftDay(d,-1);}
  return {current,best};
}
export function workoutSeconds(entries) {
  return entries.reduce((sum,e)=>sum+e.sets*(e.seconds+e.rest),0)-(entries.at(-1)?.rest||0);
}
export function expandEntries(entries,exercises) {
  return entries.flatMap((e,exerciseIndex)=>{
    const exercise=exercises.find(x=>x.id===e.exerciseId);
    if(!exercise) return [];
    return Array.from({length:e.sets},(_,setIndex)=>({...e,exercise,exerciseIndex,setIndex}));
  });
}
export function recommended(programs,settings) {
  const eligible=programs.filter(p=>p.level===settings.level && !p.entries.some(e=>settings.excluded.includes(e.exerciseId)));
  const goals=[...new Set([settings.goal,"Full Body","Build muscle","Strength training","Core strengthening","Flexibility"])];
  const selected=goals.map(goal=>eligible.find(p=>p.goal===goal&&p.id.startsWith("featured-"))||
    eligible.find(p=>p.goal===goal)).filter(Boolean);
  return [...new Set([...selected,...eligible])].slice(0,5);
}
export function filterPrograms(programs,{query="",category="All",level="All",length="All",goal="All"}={}) {
  const q=query.trim().toLowerCase();
  return programs.filter(p=>(!q||`${p.name} ${p.description} ${p.category} ${p.goal}`.toLowerCase().includes(q))&&
    (category==="All"||p.category===category)&&(level==="All"||p.level===level)&&(goal==="All"||p.goal===goal)&&
    (length==="All"||(length==="Short"?p.minutes<=15&&p.minutes>=7:p.minutes>=15)));
}
export function newDraft(program,challenge=null,settings={},catalog=[]) {
  const entries=program.entries.map(e=>({...e,rest:program.kind==="custom"?e.rest:(settings.rest??e.rest)}));
  const ids=new Set(entries.map(e=>e.exerciseId));
  const exercises=catalog.filter(x=>x.kind==="exercise"&&ids.has(x.id));
  return {id:crypto.randomUUID(),programId:program.id,name:program.name,entries,exercises,index:0,
    phase:"exercise",remaining:entries[0]?.seconds||30,elapsed:0,repsDone:0,done:[],completedSets:[],running:false,
    challengeId:challenge?.id||null,challengeDay:challenge?.day||null};
}
export function estimatedCalories(seconds,kg) {return Math.round(4*3.5*kg/200*seconds/60);}
export function displayWeight(kg,units) {return units==="lb"?kg*2.2046226218:kg;}
export function toKg(value,units) {return units==="lb"?value/2.2046226218:value;}

export function markSetComplete(player,sets,wholeExercise=false) {
  const current=sets[player.index];
  if(!current)return player;
  const completed=new Set(player.completedSets||[]);
  if(wholeExercise) sets.forEach((s,i)=>{if(s.exerciseIndex===current.exerciseIndex)completed.add(i);});
  else completed.add(player.index);
  const done=new Set(player.done||[]);
  const indices=sets.map((s,i)=>s.exerciseIndex===current.exerciseIndex?i:-1).filter(i=>i>=0);
  if(indices.every(i=>completed.has(i)))done.add(current.exerciseIndex);
  return {...player,completedSets:[...completed],done:[...done]};
}
export function jumpExercise(player,sets,direction) {
  const current=sets[player.index];
  if(!current)return player;
  const target=current.exerciseIndex+direction;
  const index=sets.findIndex(s=>s.exerciseIndex===target);
  if(index<0)return direction>0?{...player,phase:"complete",remaining:0}:player;
  const next={...player,index,phase:"exercise",remaining:sets[index].seconds,repsDone:0};
  if(direction<0) {
    next.done=(player.done||[]).filter(i=>i<target);
    next.completedSets=(player.completedSets||[]).filter(i=>i<index);
  }
  return next;
}
