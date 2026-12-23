import { useEffect, useMemo, useRef, useState } from "react";
import FitnessPhoto, { exercisePart, ModelGallery } from "../components/FitnessPhoto";
import Header from "../components/Header";
import { useApp } from "../context/AppContext";
import { useWorkspace } from "../context/WorkspaceContext";
import { unlockTimerSound, timerSound } from "../services/timerSound";
import { exercises, workoutDays, bodyParts, filterExercises, prefersGentlePlan, prescription, normalizeEntries, makeWorkoutPlan, expandWorkout, isTimed, restSeconds } from "../services/fitness";
import { scheduledWorkout } from "../services/weeklyFitnessSchedule";

function ExerciseEditor({ entry, onSave, onCancel }) {
  const [sets,setSets]=useState(entry.sets);
  const [reps,setReps]=useState(entry.reps);
  const [seconds,setSeconds]=useState(entry.seconds);
  return <form className="exercise-edit-form" onSubmit={e=>{e.preventDefault();onSave({...entry,sets,reps,seconds});}}>
    <label>Sets <input type="number" min="1" max="10" required value={sets} onChange={e=>setSets(Number(e.target.value))}/></label>
    {isTimed(entry.id)
      ? <label>Seconds per set <input type="number" min="10" max="180" required value={seconds} onChange={e=>setSeconds(Number(e.target.value))}/></label>
      : <label>Reps per set <input type="number" min="1" max="50" required value={reps} onChange={e=>setReps(Number(e.target.value))}/></label>}
    <button type="submit">Save changes</button><button type="button" onClick={onCancel}>Cancel</button>
  </form>;
}

export default function Fitness() {
  const { data, update }=useWorkspace();
  const { todayKey }=useApp();
  const today=todayKey();
  const todayLocal = new Date(`${today}T12:00:00`);
  const [day,setDay]=useState((todayLocal.getDay()+6)%7);
  const todaysWorkout = scheduledWorkout(todayLocal);
  const [profile,setProfile]=useState(data.profile);
  const [photoPart,setPhotoPart]=useState("All");
  const [modelId,setModelId]=useState("studio");
  const [zoomPhoto,setZoomPhoto]=useState(false);
  const [running,setRunning]=useState(false);
  const [index,setIndex]=useState(0);
  const [selected,setSelected]=useState(null);
  const [remaining,setRemaining]=useState(0);
  const [rest,setRest]=useState(false);
  const [finished,setFinished]=useState(false);
  const [editing,setEditing]=useState(false);
  const [editId,setEditId]=useState(null);
  const [part,setPart]=useState("All");
  const heroRef=useRef(null), deadline=useRef(0), completedRef=useRef(false);
  const plan=useMemo(()=>data.customDays[day] != null
    ? normalizeEntries(data.customDays[day],data.profile)
    : (day === (todayLocal.getDay()+6)%7 && todaysWorkout === null ? [] : makeWorkoutPlan(data.profile,day)),[data.customDays,data.profile,day,todaysWorkout,todayLocal]);
  const session=useMemo(()=>expandWorkout(plan),[plan]);
  const active=selected!==null ? session[index] : null;
  const visible=filterExercises(part);
  const visibleIds=new Set(visible.map(e=>e.id));
  const start=(id=null)=>{
    unlockTimerSound();
    const i=id===null ? 0 : session.findIndex(e=>e.id===id);
    if(!session[i]) return;
    heroRef.current?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});
    completedRef.current=false;setIndex(i);setSelected(i);setRest(false);setFinished(false);
    setRemaining(session[i].seconds);deadline.current=Date.now()+session[i].seconds*1000;setRunning(true);
  };
  const pause=()=>{
    unlockTimerSound();
    if(running) {setRemaining(Math.max(1,Math.ceil((deadline.current-Date.now())/1000)));setRunning(false);}
    else if(selected!==null) {deadline.current=Date.now()+remaining*1000;setRunning(true);}
  };
  const advance=()=>{
    if(!rest) {
      if(index>=session.length-1) {
        setRunning(false);setSelected(null);setFinished(true);
        if(!completedRef.current) {
          completedRef.current=true;
          update(current=>({workouts:[...current.workouts,{id:crypto.randomUUID(),date:today,minutes:Math.ceil(session.reduce((n,e)=>n+e.seconds+restSeconds,0)/60),day}]}));
        }
      } else {setRest(true);setRemaining(restSeconds);deadline.current=Date.now()+restSeconds*1000;}
    } else {
      setIndex(index+1);setSelected(index+1);setRest(false);
      setRemaining(session[index+1].seconds);deadline.current=Date.now()+session[index+1].seconds*1000;
    }
  };
  const advanceRef=useRef(advance);
  useEffect(()=>{advanceRef.current=advance;});
  useEffect(()=>{
    if(!running) return;
    let previous=Math.ceil((deadline.current-Date.now())/1000);
    const timer=setInterval(()=>{
      const left=Math.max(0,Math.ceil((deadline.current-Date.now())/1000));
      timerSound(previous,left);previous=left;
      setRemaining(left);
      if(left===0) {clearInterval(timer);advanceRef.current();}
    },150);
    return ()=>clearInterval(timer);
  },[running,index,rest]);
  const stop=()=>{setRunning(false);setSelected(null);};
  const changeDay=d=>{stop();setFinished(false);setDay(d);setEditing(false);setEditId(null);};
  const customize=entries=>{
    stop();setFinished(false);
    update(current=>({customDays:{...current.customDays,[day]:entries.map(({id,sets,reps,seconds})=>({id,sets,reps,seconds}))}}));
  };
  const toggleExercise=(id,checked)=>customize(checked ? [...plan,prescription(id,data.profile)] : plan.filter(p=>p.id!==id));
  const saveProfile=e=>{e.preventDefault();stop();update({profile});setFinished(false);};
  const resetPlan=()=>{
    const next={...data.customDays};delete next[day];update({customDays:next});stop();setEditId(null);
  };
  return <main className="main-content"><Header title="Fitness" />
    <div className="dashboard-content fitness-page">
      <section className="fitness-hero" ref={heroRef}>
        <div className="fitness-hero-copy"><p className="studio-kicker">DAYFLOW FITNESS</p>
          <h1>Move with purpose.</h1><p>Home workouts. No equipment. Your pace.</p>
          <div className="fitness-tags"><span>Bodyweight</span><span>{data.profile.level}</span><span>{data.profile.minutes} min goal</span></div>
          {!active && <label className="fitness-photo-control">Body area
            <select value={photoPart} onChange={e=>setPhotoPart(e.target.value)}>
              {["All",...bodyParts].map(p=><option key={p}>{p}</option>)}
            </select>
          </label>}
          {!active && photoPart!=="All" && <button type="button" className="photo-zoom-button" onClick={()=>setZoomPhoto(v=>!v)}>{zoomPhoto?"Show full photo":"Zoom to area"}</button>}
          {!active && <button className="fitness-primary" onClick={()=>start()} disabled={!session.length}>▶ Start workout</button>}
          {active && <section className="hero-timer" aria-live="polite">
            <div><p className="studio-kicker">{rest?"RECOVERY":`SET ${active.setNumber} OF ${active.totalSets}`}</p>
              <h2>{rest?"Rest and breathe":active.name}</h2><p>{rest?"Relax before the next movement.":active.tip}</p>
              {!rest && !isTimed(active.id) && <p>Target · {active.reps} reps</p>}
              {!rest && active.motion==="breath" && <p className="breath-cue">{remaining%6>3?"Gentle lift":"Fully relax"} · breathe normally</p>}
            </div>
            <strong className="timer-digits">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")}</strong>
            <div className="badge-row"><button onClick={pause}>{running?"Pause":"Resume"}</button>
              <button onClick={advance}>Next</button><button onClick={stop}>End session</button></div>
          </section>}
        </div>
        <FitnessPhoto part={active?exercisePart(active):photoPart} modelId={modelId} zoom={!active&&zoomPhoto}/>
      </section>
      <ModelGallery part={active?exercisePart(active):photoPart} modelId={modelId} onSelect={setModelId} onView={()=>heroRef.current?.scrollIntoView({behavior:"smooth",block:"start"})}/>
      {finished && <p className="studio-message" role="status">Workout complete! Your session was saved.</p>}
      <section className="studio-card"><h2>Build your plan</h2>
        <p>Height and weight help select a gentler starting plan when appropriate. Your experience and comfort also matter.</p>
        <form className="fitness-form" onSubmit={saveProfile}>
          <label>Age <input type="number" min="18" max="100" required value={profile.age} onChange={e=>setProfile({...profile,age:Number(e.target.value)})}/></label>
          <label>Height (cm) <input type="number" min="100" max="250" required value={profile.height} onChange={e=>setProfile({...profile,height:Number(e.target.value)})}/></label>
          <label>Weight (kg) <input type="number" min="25" max="350" required value={profile.weight??70} onChange={e=>setProfile({...profile,weight:Number(e.target.value)})}/></label>
          <label>Level <select value={profile.level} onChange={e=>setProfile({...profile,level:e.target.value})}>{["Beginner","Intermediate","Advanced"].map(v=><option key={v}>{v}</option>)}</select></label>
          <label>Minutes <input type="number" min="5" max="60" required value={profile.minutes} onChange={e=>setProfile({...profile,minutes:Number(e.target.value)})}/></label>
          <button type="submit">Save profile</button>
        </form>
        <p>{prefersGentlePlan(data.profile)?"Gentler exercise selection is on.":"Standard exercise selection is on."} Customized days stay as you set them.</p>
      </section>
      <section className="studio-card"><h2>Weekly workouts</h2>
        <p className="studio-message" role="status">{day === (todayLocal.getDay()+6)%7 ? (todaysWorkout === null ? "Today is a scheduled rest day." : `Today’s scheduled workout is Day ${todaysWorkout}.`) : `Viewing ${workoutDays[day]} workout.`}</p>
        <div className="studio-tabs">{workoutDays.map((d,i)=><button key={d} className={day===i?"chosen":""} onClick={()=>changeDay(i)}>{d.slice(0,3)}</button>)}</div>
        <p>Estimated session · {Math.ceil(session.reduce((n,e)=>n+e.seconds+restSeconds,0)/60)} min</p>
        <div className="badge-row"><button onClick={()=>{setEditing(!editing);setEditId(null);}}>{editing?"Done editing":"Customize day"}</button>
          {data.customDays[day]!=null && <button onClick={resetPlan}>Use generated plan</button>}</div>
        <label className="body-part-filter">Filter by body part <select value={part} onChange={e=>{setPart(e.target.value);setPhotoPart(e.target.value);}}>
          {["All",...bodyParts].map(p=><option key={p}>{p}</option>)}
        </select></label>
        {part!=="All" && <div className="body-area-preview"><FitnessPhoto part={part} modelId={modelId} compact/><p>Showing the {part.toLowerCase()} area.</p></div>}
        {editing && <div className="exercise-picker">{visible.map(e=><label key={e.id}><input type="checkbox" checked={plan.some(p=>p.id===e.id)}
          onChange={ev=>toggleExercise(e.id,ev.target.checked)}/> {e.name}</label>)}</div>}
        <div className="exercise-list">{plan.filter(e=>visibleIds.has(e.id)).map(e=><article key={e.id}>
          <span className="exercise-number">{plan.findIndex(p=>p.id===e.id)+1}</span>
          <div><button type="button" className="exercise-name-button" onClick={()=>{setPhotoPart(exercisePart(e));heroRef.current?.scrollIntoView({behavior:"smooth",block:"start"});}}> {e.name} · View area</button><p>{e.area} · {e.sets} sets × {isTimed(e.id)?e.seconds+"s":e.reps+" reps"}</p>
            {editId===e.id && <ExerciseEditor key={e.id} entry={e} onCancel={()=>setEditId(null)}
              onSave={entry=>{customize(plan.map(p=>p.id===entry.id?entry:p));setEditId(null);}}/>}
          </div>
          <button onClick={()=>setEditId(editId===e.id?null:e.id)}>{editId===e.id?"Close":"Edit sets & reps"}</button>
          <button onClick={()=>start(e.id)}>Start here</button>
        </article>)}</div>
        {!plan.length && <p>Select exercises to build this day.</p>}
        {!!plan.length && !plan.some(e=>visibleIds.has(e.id)) && <p>No exercises for this body part on this day. Customize the day to add one.</p>}
      </section>
      <section className="studio-card"><h2>Session history</h2><p>{data.workouts.length} workouts logged on this device.</p>
        {[...data.workouts].reverse().slice(0,10).map(w=><p key={w.id}>{w.date} · {w.minutes} min · {workoutDays[w.day]}</p>)}</section>
      <p className="fitness-note">Move within a comfortable range. Stop if you feel pain or dizziness. Pelvic floor work includes full relaxation. Ask a clinician about symptoms or exercise restrictions. Photos show approximate body areas for reference. Front and back photos may feature different models. Photos by <a href="https://www.pexels.com/photo/man-standing-in-underwear-and-showing-off-muscles-26222781/" target="_blank" rel="noreferrer">Instituto Alpha Fitness</a> and <a href="https://www.pexels.com/photo/a-bodybuilder-showing-his-back-9105283/" target="_blank" rel="noreferrer">Wagner Robson</a> via Pexels.</p>
    </div></main>;
}
