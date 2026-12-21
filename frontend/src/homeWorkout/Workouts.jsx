import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useHomeWorkout } from "./Context";
import { newDraft, workoutSeconds } from "./logic";
import ExerciseDemo from "./ExerciseDemo";

export function useStartWorkout() {
  const {data,update,catalog}=useHomeWorkout();
  const navigate=useNavigate();
  return (program,challenge=null,patch={})=>{
    if(data.draft && !window.confirm("Replace your saved workout progress?")) return;
    update({...patch,draft:newDraft(program,challenge,data.settings,catalog)});
    navigate("/home-workout/player");
  };
}
export function WorkoutCard({program,action="Start workout"}) {
  const navigate=useNavigate();
  const {catalog}=useHomeWorkout();
  const motion=catalog.find(e=>e.id===program.entries[0]?.exerciseId)?.motion;
  return <article className="hw-card">
    <div className="hw-thumb"><ExerciseDemo motion={motion}/></div>
    <div className="hw-card-copy"><span className="hw-pill">{program.level}</span><h3>{program.name}</h3>
      <p>{program.minutes} min · {program.entries.length} exercises</p>
      <button onClick={()=>navigate(`/home-workout/workout/${program.id}`)}>{action}</button>
    </div>
  </article>;
}
export function WorkoutDetails() {
  const {id}=useParams(),{catalog,data,update}=useHomeWorkout(),navigate=useNavigate(),start=useStartWorkout();
  const p=[...data.customWorkouts,...catalog.filter(x=>x.kind==="program")].find(x=>x.id===id);
  if(!p)return <p>Workout unavailable. <button onClick={()=>navigate("/home-workout/discover")}>Discover workouts</button></p>;
  const exercises=catalog.filter(x=>x.kind==="exercise");
  const draft=data.draft?.programId===id?data.draft:null;
  const remove=()=>{
    if(window.confirm("Delete this custom workout?")) {
      update({customWorkouts:data.customWorkouts.filter(x=>x.id!==id)});
      navigate("/home-workout/builder");
    }
  };
  return <section className="hw-panel">
    <div className="hw-detail-head"><div><span className="hw-pill">{p.level}</span><h2>{p.name}</h2>
      <p>{p.description}</p><p>{Math.ceil(workoutSeconds(p.entries)/60)} min · {p.entries.length} exercises</p></div>
      <div className="hw-thumb"><ExerciseDemo motion={exercises.find(e=>e.id===p.entries[0]?.exerciseId)?.motion}/></div></div>
    <div className="hw-actions"><button className="hw-primary" onClick={()=>draft?navigate("/home-workout/player"):start(p)}>{draft?"Continue workout":"Start workout"}</button>
      {draft&&<button onClick={()=>start(p)}>Start over</button>}
      {p.kind==="custom"&&<><button onClick={()=>navigate(`/home-workout/builder/${id}`)}>Edit workout</button><button onClick={remove}>Delete workout</button></>}</div>
    <h3>Exercises</h3><div className="hw-list">{p.entries.map((e,i)=>{
      const x=exercises.find(x=>x.id===e.exerciseId);
      return <article key={i}><span className="hw-number">{i+1}</span><div><strong>{x?.name||"Unavailable exercise"}</strong>
        <p>{e.sets} sets · {e.reps?e.reps+" reps":e.seconds+" sec"} · {e.rest}s rest</p><small>{x?.tip}</small></div></article>;
    })}</div>
  </section>;
}
export function ChallengeDetails() {
  const {id}=useParams(),{catalog,data,update,sessions}=useHomeWorkout(),navigate=useNavigate(),start=useStartWorkout();
  const c=catalog.find(x=>x.kind==="challenge"&&x.id===id);
  if(!c)return <p>Challenge unavailable.</p>;
  const started=data.challenges[id];
  const completed=new Set(sessions.filter(s=>s.challengeId===id).map(s=>s.challengeDay));
  const next=Array.from({length:28},(_,i)=>i+1).find(d=>!completed.has(d));
  const launch=()=>{
    const p=catalog.find(x=>x.id===c.programIds[next-1]&&x.kind==="program");
    if(!p)return;
    if(data.draft?.challengeId===id&&data.draft?.challengeDay===next)navigate("/home-workout/player");
    else start(p,{id,day:next},{challenges:{...data.challenges,[id]:{started:true}}});
  };
  return <section className="hw-panel"><span className="hw-pill">{c.days} days</span><h2>{c.name}</h2><p>{c.description}</p>
    <div className="hw-progress"><span style={{width:`${completed.size/28*100}%`}}/></div>
    <p>{completed.size} of 28 days completed</p>
    {next&&<button className="hw-primary" onClick={launch}>{started?"Continue challenge":"Start challenge"}</button>}
    <h3>Daily workouts</h3><div className="hw-challenge-days">{c.programIds.map((pid,i)=>{
      const p=catalog.find(x=>x.id===pid);
      return <button key={i} disabled={!p} onClick={()=>navigate(`/home-workout/workout/${pid}`)} className={completed.has(i+1)?"done":""}>
        Day {i+1}<small>{completed.has(i+1)?"Completed":p?.name||"Unavailable"}</small></button>;
    })}</div>
  </section>;
}

export function Builder() {
  const {id}=useParams(),{data,update,catalog}=useHomeWorkout(),navigate=useNavigate();
  const existing=data.customWorkouts.find(p=>p.id===id);
  const [name,setName]=useState(existing?.name||"");
  const [level,setLevel]=useState(existing?.level||data.settings.level);
  const [entries,setEntries]=useState(existing?.entries||[]);
  const exercises=catalog.filter(x=>x.kind==="exercise");
  const [pick,setPick]=useState(exercises[0]?.id||"");
  const add=()=>{
    const x=exercises.find(e=>e.id===pick);
    if(x)setEntries(old=>[...old,{exerciseId:x.id,sets:1,reps:x.reps,seconds:x.seconds,rest:data.settings.rest}]);
  };
  const patch=(i,fields)=>setEntries(old=>old.map((e,j)=>i===j?{...e,...fields}:e));
  const reorder=(i,d)=>setEntries(old=>{const next=[...old];[next[i],next[i+d]]=[next[i+d],next[i]];return next;});
  const save=e=>{
    e.preventDefault();if(!entries.length)return;
    const p={id:existing?.id||crypto.randomUUID(),kind:"custom",name:name.trim(),level,category:"Full Body",
      goal:"Custom",description:"Your custom bodyweight workout.",entries,minutes:Math.max(1,Math.ceil(workoutSeconds(entries)/60))};
    update({customWorkouts:[p,...data.customWorkouts.filter(x=>x.id!==p.id)]});
    navigate(`/home-workout/workout/${p.id}`);
  };
  return <section className="hw-panel"><h2>{existing?"Edit custom workout":"Custom workout builder"}</h2>
    <form onSubmit={save} className="hw-form">
      <label>Workout name<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>Difficulty<select value={level} onChange={e=>setLevel(e.target.value)}>{["Beginner","Intermediate","Advanced"].map(l=><option key={l}>{l}</option>)}</select></label>
      <div className="hw-row"><label>Exercise<select value={pick} onChange={e=>setPick(e.target.value)}>{exercises.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <button type="button" onClick={add}>Add exercise</button></div>
      {entries.map((e,i)=><article className="hw-edit-entry" key={i}><strong>{i+1}. {exercises.find(x=>x.id===e.exerciseId)?.name||"Unavailable"}</strong>
        <div className="hw-fields">{[["sets","Sets",1,10],["reps","Reps (0 for timed)",0,100],["seconds","Seconds per set",5,600],["rest","Rest seconds",0,600]].map(([k,label,min,max])=>
          <label key={k}>{label}<input type="number" required min={min} max={max} value={e[k]} onChange={ev=>patch(i,{[k]:Number(ev.target.value)})}/></label>)}</div>
        <div className="hw-actions"><button type="button" disabled={!i} onClick={()=>reorder(i,-1)}>Up</button>
          <button type="button" disabled={i===entries.length-1} onClick={()=>reorder(i,1)}>Down</button>
          <button type="button" onClick={()=>setEntries(old=>old.filter((_,j)=>i!==j))}>Remove</button></div></article>)}
      <button className="hw-primary" disabled={!entries.length||!name.trim()} type="submit">Save workout</button>
    </form>
    <h3>Saved custom workouts</h3><div className="hw-grid">{data.customWorkouts.map(p=><WorkoutCard key={p.id} program={p}/>)}</div>
  </section>;
}
