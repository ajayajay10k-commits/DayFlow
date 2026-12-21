import { useState } from "react";
import CatalogManager from "./CatalogManager";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useHomeWorkout } from "./Context";
import { WorkoutCard } from "./Workouts";
import { filterPrograms, recommended, weekDays, streaks, localDay, shiftDay, displayWeight, toKg } from "./logic";

export const categories=["Abs","Arms","Forearms","Chest","Legs","Shoulders","Back","Full Body"];
export const levels=["Beginner","Intermediate","Advanced"];
const goals=["Full Body","Build muscle","Strength training","Core strengthening","Flexibility",...categories.filter(c=>c!=="Full Body")];
function Cards({items}) {
  return items.length?<div className="hw-grid">{items.map(p=><WorkoutCard key={p.id} program={p}/>)}</div>:<p>No matching workouts.</p>;
}
export function Training() {
  const {data,update,catalog,sessions}=useHomeWorkout(),navigate=useNavigate();
  const programs=catalog.filter(x=>x.kind==="program");
  const days=weekDays(),count=sessions.filter(s=>days.includes(s.dayKey)).length;
  const streak=streaks(sessions);
  return <>
    <section className="hw-banner"><div><p className="hw-eyebrow">YOUR TRAINING</p><h2>Home Workout</h2>
      <p>Bodyweight training, one session at a time.</p><div className="hw-actions">
      <button className="hw-primary" onClick={()=>navigate("/home-workout/discover")}>Discover workouts</button>
      <button onClick={()=>navigate("/home-workout/builder")}>Create workout</button></div></div>
      <div className="hw-streak"><strong>{streak.current}</strong><span>day streak</span></div></section>
    {data.draft && <section className="hw-panel hw-row"><div><h3>Unfinished workout</h3><p>{data.draft.name}</p></div>
      <button className="hw-primary" onClick={()=>navigate("/home-workout/player")}>Resume workout</button></section>}
    <section className="hw-panel"><div className="hw-row"><div><h2>Weekly goal</h2><p>{count} of {data.settings.weeklyGoal} workouts</p></div>
      <label>Goal <input type="number" min="1" max="14" value={data.settings.weeklyGoal} onChange={e=>{const n=Number(e.target.value);if(n>=1&&n<=14)update({settings:{...data.settings,weeklyGoal:n}});}}/></label></div>
      <div className="hw-progress"><span style={{width:`${Math.min(100,count/data.settings.weeklyGoal*100)}%`}}/></div>
      <div className="hw-week">{days.map(d=><div key={d} className={sessions.some(s=>s.dayKey===d)?"done":""}>
        <span>{new Date(d+"T12:00:00").toLocaleDateString(undefined,{weekday:"short"})}</span><strong>{Number(d.slice(-2))}</strong></div>)}</div>
    </section>
    <section className="hw-panel"><h2>Challenges</h2><div className="hw-grid">{catalog.filter(x=>x.kind==="challenge").map(c=>{
      const n=new Set(sessions.filter(s=>s.challengeId===c.id).map(s=>s.challengeDay)).size;
      return <article className="hw-challenge-card" key={c.id}><span className="hw-pill">{c.days} days</span><h3>{c.name}</h3><p>{c.description}</p>
        <div className="hw-progress"><span style={{width:`${n/28*100}%`}}/></div><p>{n} / 28 days completed</p>
        <button onClick={()=>navigate(`/home-workout/challenge/${c.id}`)}>{data.challenges[c.id]?.started?"Continue challenge":"Start challenge"}</button></article>;
    })}</div></section>
    <section className="hw-panel"><h2>Recommended for you</h2><p>Based on your level and goal.</p><Cards items={recommended(programs,data.settings)}/></section>
    <section className="hw-panel"><h2>Body focus</h2><div className="hw-chips">{categories.map(c=><button key={c} onClick={()=>navigate(`/home-workout/discover?category=${encodeURIComponent(c)}`)}>{c}</button>)}</div></section>
  </>;
}
export function Discover() {
  const {catalog,data,sessions}=useHomeWorkout(),[params,setParams]=useSearchParams();
  const query=params.get("q")||"",category=params.get("category")||"All";
  const level=params.get("level")||"All",length=params.get("length")||"All",goal=params.get("goal")||"All";
  const programs=[...data.customWorkouts,...catalog.filter(x=>x.kind==="program")];
  const filtered=filterPrograms(programs,{query,category,level,length,goal});
  const recent=[...new Set(sessions.map(s=>s.programId))].slice(0,4).map(id=>programs.find(p=>p.id===id)).filter(Boolean);
  const filters=(key,value)=>{const next=new URLSearchParams(params);if(value==="All"||!value)next.delete(key);else next.set(key,value);setParams(next,{replace:true});};
  return <><section className="hw-panel"><h2>Discover workouts</h2><div className="hw-fields">
    <label>Search<input value={query} placeholder="Search workouts" onChange={e=>filters("q",e.target.value)}/></label>
    <label>Body focus<select value={category} onChange={e=>filters("category",e.target.value)}>{["All",...categories].map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Level<select value={level} onChange={e=>filters("level",e.target.value)}>{["All",...levels].map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Duration<select value={length} onChange={e=>filters("length",e.target.value)}><option>All</option><option value="Short">7–15 minutes</option><option value="Long">15+ minutes</option></select></label>
    <label>Goal<select value={goal} onChange={e=>filters("goal",e.target.value)}>{["All",...goals].map(g=><option key={g}>{g}</option>)}</select></label>
  </div></section>
  {!query&&category==="All"&&level==="All"&&length==="All"&&goal==="All"&&recent.length>0&&<section className="hw-panel"><h2>Recent workouts</h2><Cards items={recent}/></section>}
  <section className="hw-panel"><h2>Workout library</h2><Cards items={filtered}/></section></>;
}
function WeightChart({weights,units}) {
  if(!weights.length)return <p>Record your first weight to see your progress.</p>;
  const values=weights.map(w=>displayWeight(w.kg,units));
  const min=Math.min(...values)-1,max=Math.max(...values)+1;
  const points=values.map((v,i)=>[45+i*440/Math.max(1,values.length-1),145-(v-min)/(max-min)*120]);
  return <svg className="hw-chart" viewBox="0 0 510 180" role="img" aria-label={`Weight trend in ${units}`}>
    {[25,85,145].map(y=><path key={y} d={`M45 ${y} H485`} stroke="#c8d8ec" strokeDasharray="4 4"/>)}
    <text x="2" y="29">{max.toFixed(1)}</text><text x="2" y="149">{min.toFixed(1)}</text>
    <polyline points={points.map(p=>p.join(",")).join(" ")} fill="none" stroke="#2368c8" strokeWidth="3"/>
    {points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4" fill="#2368c8"><title>{weights[i].dayKey}: {values[i].toFixed(1)} {units}</title></circle>)}
    <text x="45" y="172">{weights[0].dayKey}</text><text x="485" y="172" textAnchor="end">{weights.at(-1).dayKey}</text>
  </svg>;
}
export function Report() {
  const {sessions,weights,saveWeight,data,update}=useHomeWorkout(),units=data.settings.units;
  const [day,setDay]=useState(localDay()),[weight,setWeight]=useState(""),[message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const streak=streaks(sessions),days=Array.from({length:28},(_,i)=>shiftDay(localDay(),i-27));
  const save=async e=>{
    e.preventDefault();const kg=toKg(Number(weight),units);
    if(kg<25||kg>350){setMessage("Enter a valid weight between 25 and 350 kg equivalent.");return;}
    setBusy(true);
    try {await saveWeight(day,kg);if(!weights.length||day>=weights.at(-1).dayKey)update({profile:{...data.profile,weight:kg}});setMessage("Weight saved.");setWeight("");}
    catch(err){setMessage(err.message);}finally{setBusy(false);}
  };
  return <>
    <section className="hw-panel"><h2>Workout report</h2><div className="hw-stats">
      {[["Workouts",sessions.length],["Minutes",Math.round(sessions.reduce((n,s)=>n+s.seconds,0)/60)],
        ["Est. calories",sessions.reduce((n,s)=>n+s.calories,0)],["Current streak",streak.current],["Best streak",streak.best]].map(([label,value])=>
        <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
      <h3>Activity · last 28 days</h3><div className="hw-calendar">{days.map(d=><div key={d} title={d} className={sessions.some(s=>s.dayKey===d)?"done":""}>{Number(d.slice(-2))}</div>)}</div>
      <h3>Workout history</h3>{sessions.length? <div className="hw-list">{sessions.map(s=><article key={s.id}><div><strong>{s.name}</strong><p>{s.dayKey} · {Math.ceil(s.seconds/60)} min · {s.exercisesCompleted} exercises · {s.calories} est. kcal</p></div></article>)}</div>:<p>No completed workouts yet.</p>}
    </section>
    <section className="hw-panel"><h2>Weight tracking</h2>
      <p>Current weight · {displayWeight(weights.at(-1)?.kg??data.profile.weight,units).toFixed(1)} {units}</p>
      <form className="hw-fields" onSubmit={save}><label>Date<input type="date" required max={localDay()} value={day} onChange={e=>setDay(e.target.value)}/></label>
        <label>Weight ({units})<input type="number" min="1" step=".1" required value={weight} onChange={e=>setWeight(e.target.value)}/></label>
        <button className="hw-primary" disabled={busy}>Save weight</button></form>
      {message&&<p role="status">{message}</p>}<WeightChart weights={weights} units={units}/>
      <div className="hw-list">{[...weights].reverse().map(w=><article key={w.dayKey}><span>{w.dayKey} · {displayWeight(w.kg,units).toFixed(1)} {units}</span>
        <button onClick={()=>{setDay(w.dayKey);setWeight(displayWeight(w.kg,units).toFixed(1));}}>Edit</button></article>)}</div>
    </section>
  </>;
}

export function WorkoutSettings() {
  const {data,update,catalog,canManage}=useHomeWorkout();
  const [form,setForm]=useState(data.settings),[message,setMessage]=useState("");
  const patch=(k,v)=>setForm(old=>({...old,[k]:v}));
  const save=async e=>{
    e.preventDefault();
    if(form.reminders&&"Notification" in window && Notification.permission!=="granted") {
      const permission=await Notification.requestPermission();
      if(permission!=="granted"){setMessage("Browser notifications were not enabled.");return;}
    }
    if(form.reminders&&!("Notification" in window)){setMessage("Notifications are unavailable in this browser.");return;}
    update({settings:form});setMessage("Settings updated.");
  };
  return <><section className="hw-panel"><h2>Workout settings</h2>
    <form className="hw-form" onSubmit={save}>
      <div className="hw-fields">
        <label>Weekly goal<input type="number" min="1" max="14" required value={form.weeklyGoal} onChange={e=>patch("weeklyGoal",Number(e.target.value))}/></label>
        <label>Rest seconds<input type="number" min="0" max="600" required value={form.rest} onChange={e=>patch("rest",Number(e.target.value))}/></label>
        <label>Default difficulty<select value={form.level} onChange={e=>patch("level",e.target.value)}>{levels.map(l=><option key={l}>{l}</option>)}</select></label>
        <label>Goal<select value={form.goal} onChange={e=>patch("goal",e.target.value)}>{goals.map(l=><option key={l}>{l}</option>)}</select></label>
        <label>Units<select value={form.units} onChange={e=>patch("units",e.target.value)}><option>kg</option><option>lb</option></select></label>
        <label>Reminder time<input type="time" required value={form.reminderTime} onChange={e=>patch("reminderTime",e.target.value)}/></label>
      </div>
      {[["sound","Sound effects"],["voice","Voice guidance"],["reminders","Workout reminders"]].map(([k,l])=><label className="hw-check" key={k}>
        <input type="checkbox" checked={form[k]} onChange={e=>patch(k,e.target.checked)}/>{l}</label>)}
      <small>Reminders appear while DayFlow is open.</small>
      <fieldset><legend>Exclude exercises from recommendations</legend><div className="hw-check-grid">
        {catalog.filter(x=>x.kind==="exercise").map(x=><label className="hw-check" key={x.id}><input type="checkbox"
          checked={form.excluded.includes(x.id)} onChange={e=>patch("excluded",e.target.checked?[...form.excluded,x.id]:form.excluded.filter(id=>id!==x.id))}/>{x.name}</label>)}
      </div></fieldset>
      <button className="hw-primary">Save settings</button>{message&&<p role="status">{message}</p>}
    </form>
  </section>{canManage&&<CatalogManager/>}</>;
}



