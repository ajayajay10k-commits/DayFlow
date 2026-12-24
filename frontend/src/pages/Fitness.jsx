import { useEffect, useMemo, useRef, useState } from "react";
import FitnessPhoto, { exercisePart, ModelGallery } from "../components/FitnessPhoto";
import Header from "../components/Header";
import { useApp } from "../context/AppContext";
import { useWorkspace } from "../context/WorkspaceContext";
import { unlockTimerSound, timerSound } from "../services/timerSound";
import { exercises, workoutDays, bodyParts, filterExercises, prefersGentlePlan, prescription, normalizeEntries, makeWorkoutPlan, makePosturePlan, expandWorkout, isTimed, restSeconds } from "../services/fitness";
import { scheduledWorkout, scheduledPosture } from "../services/weeklyFitnessSchedule";

function ExerciseEditor({ entry, onSave, onCancel }) {
  const [sets,setSets]=useState(entry.sets);
  const [reps,setReps]=useState(entry.reps);
  const [seconds,setSeconds]=useState(entry.seconds);
  return <form className="exercise-edit-form" onSubmit={e=>{e.preventDefault();onSave({...entry,sets,reps,seconds});}}>
    <label>Sets <input type="number" min="1" max="10" required value={sets} onChange={e=>setSets(Number(e.target.value))}/></label>
    {isTimed(entry.id) || entry.mode==="time"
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
  const [routine,setRoutine]=useState("Workout");
  const [templateName,setTemplateName]=useState("");
  const [customName,setCustomName]=useState("");
  const [customArea,setCustomArea]=useState("Full body");
  const [customMode,setCustomMode]=useState("reps");
  const [customTarget,setCustomTarget]=useState(10);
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
  const planDate = useMemo(() => { const value=new Date(todayLocal); value.setDate(value.getDate()-((value.getDay()+6)%7)+day); return value; },[todayLocal,day]);
  const planKey = routine + ":" + day;
  const storedPlan = data.customDays[planKey] ?? (routine==="Workout" ? data.customDays[day] : undefined);
  const mode = data.planModes?.[routine] || (storedPlan != null ? "custom" : "default");
  const routineScheduled = routine==="Workout" ? scheduledWorkout(planDate)!==null : scheduledPosture(planDate)!==null;
  const defaultPlan = useMemo(() => !routineScheduled ? [] : routine==="Workout" ? makeWorkoutPlan(data.profile,day) : makePosturePlan(data.profile,day),[routine,routineScheduled,data.profile,day]);
  const plan=useMemo(()=>mode==="custom" && storedPlan != null ? normalizeEntries(storedPlan,data.profile) : defaultPlan,[mode,storedPlan,defaultPlan,data.profile]);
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
          update(current=>({workouts:[...current.workouts,{id:crypto.randomUUID(),date:today,minutes:Math.ceil(session.reduce((n,e)=>n+e.seconds+restSeconds,0)/60),day,routine}]}));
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
    update(current=>({planModes:{...current.planModes,[routine]:"custom"},customDays:{...current.customDays,[planKey]:entries}}));
  };
  const toggleExercise=(id,checked)=>{
    if(checked) customize([...plan,prescription(id,data.profile)]);
    else { const removed=plan.find(item=>item.id===id);
      if(removed) update(current=>({planModes:{...current.planModes,[routine]:"custom"},
        customDays:{...current.customDays,[planKey]:plan.filter(item=>item.id!==id)},
        removedExercises:[...(current.removedExercises||[]),{...removed,archiveId:crypto.randomUUID(),routine,day}]}));
    }
  };
  const addCustomExercise=e=>{
    e.preventDefault();const name=customName.trim();if(!name)return;
    const entry={id:"custom-"+crypto.randomUUID(),name,area:customArea,sets:2,reps:customMode==="reps"?Number(customTarget):10,
      seconds:customMode==="time"?Number(customTarget):30,mode:customMode,motion:"custom",tip:"Use a comfortable pace."};
    customize([...plan,entry]);setCustomName("");
  };
  const saveTemplate=e=>{
    e.preventDefault();const name=templateName.trim();if(!name||!plan.length)return;
    update(current=>({workoutTemplates:[...(current.workoutTemplates||[]),{id:crypto.randomUUID(),name,routine,entries:plan}]}));
    setTemplateName("");
  };
  const loadTemplate=template=>{stop();setEditing(false);setRoutine(template.routine);
    update(current=>({planModes:{...current.planModes,[template.routine]:"custom"},customDays:{...current.customDays,[template.routine+":"+day]:template.entries}}));
  };
  const removeTemplate=id=>update(current=>{const item=(current.workoutTemplates||[]).find(x=>x.id===id);
    return {workoutTemplates:(current.workoutTemplates||[]).filter(x=>x.id!==id),
      removedTemplates:item?[...(current.removedTemplates||[]),{...item,archiveId:crypto.randomUUID()}]:current.removedTemplates||[]};
  });
  const restoreExercise=item=>{stop();setRoutine(item.routine);setDay(item.day);
    update(current=>({planModes:{...current.planModes,[item.routine]:"custom"},
      customDays:{...current.customDays,[item.routine+":"+item.day]:[...(current.customDays[item.routine+":"+item.day]||[]),
        {id:item.id,name:item.name,area:item.area,sets:item.sets,reps:item.reps,seconds:item.seconds,mode:item.mode,motion:item.motion,tip:item.tip}]
        .filter((entry,index,array)=>array.findIndex(other=>other.id===entry.id)===index)},
      removedExercises:(current.removedExercises||[]).filter(x=>x.archiveId!==item.archiveId)}));
  };
  const restoreTemplate=item=>update(current=>({workoutTemplates:[...(current.workoutTemplates||[]),{id:crypto.randomUUID(),name:item.name,routine:item.routine,entries:item.entries}],
    removedTemplates:(current.removedTemplates||[]).filter(x=>x.archiveId!==item.archiveId)}));
  const resetPlan=()=>{
    update(current=>({planModes:{...current.planModes,[routine]:"default"},
      removedTemplates:plan.length?[...(current.removedTemplates||[]),{archiveId:crypto.randomUUID(),name:routine+" "+workoutDays[day]+" custom plan",routine,entries:plan}]:current.removedTemplates||[],
      customDays:Object.fromEntries(Object.entries(current.customDays).filter(([key])=>key!==planKey && !(routine==="Workout"&&key===String(day))))}));
    stop();setEditId(null);
  };
  const saveProfile=e=>{e.preventDefault();stop();update({profile});setFinished(false);};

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
      <section className="studio-card workout-builder"><div className="workout-section-heading"><div><p className="studio-kicker">YOUR WEEKLY MOVEMENT</p><h2>Workout &amp; posture plans</h2><p>Choose a balanced default routine or build your own day.</p></div></div><div className="workout-routine-tabs">{["Workout","Posture"].map(name=><button type="button" key={name} className={routine===name?"chosen":""} onClick={()=>{stop();setRoutine(name);setEditing(false);setEditId(null);}}>{name==="Workout"?"Strength workout":"Posture & mobility"}</button>)}</div><div className="workout-mode-row"><button type="button" className={mode==="default"?"selected":""} onClick={()=>{stop();update(current=>({planModes:{...current.planModes,[routine]:"default"}}));setEditing(false);}}>Recommended default</button><button type="button" className={mode==="custom"?"selected":""} onClick={()=>{stop();update(current=>({planModes:{...current.planModes,[routine]:"custom"},...(current.customDays[planKey]==null?{customDays:{...current.customDays,[planKey]:defaultPlan}}:{})}));setEditing(true);}}>Build a custom plan</button></div>
        <p className="studio-message" role="status">{routineScheduled ? routine + " plan · " + workoutDays[day] : workoutDays[day] + " is a recovery day. Choose Custom to add exercises."}</p>
        <div className="studio-tabs">{workoutDays.map((d,i)=><button key={d} className={day===i?"chosen":""} onClick={()=>changeDay(i)}>{d.slice(0,3)}</button>)}</div>
        <p>Estimated session · {Math.ceil(session.reduce((n,e)=>n+e.seconds+restSeconds,0)/60)} min</p>
        <div className="badge-row">{mode==="custom"&&<button type="button" onClick={()=>{setEditing(!editing);setEditId(null);}}>{editing?"Done editing":"Choose exercises"}</button>}{mode==="custom"&&<button type="button" onClick={resetPlan}>Restore recommended default</button>}</div>
        {mode==="custom"&&<form className="workout-template-save" onSubmit={saveTemplate}><input aria-label="Plan name" maxLength={60} value={templateName} onChange={e=>setTemplateName(e.target.value)} placeholder="Name this reusable plan"/><button type="submit" disabled={!templateName.trim()||!plan.length}>Save plan</button></form>}

        <label className="body-part-filter">Filter by body part <select value={part} onChange={e=>{setPart(e.target.value);setPhotoPart(e.target.value);}}>
          {["All",...bodyParts].map(p=><option key={p}>{p}</option>)}
        </select></label>
        {part!=="All" && <div className="body-area-preview"><FitnessPhoto part={part} modelId={modelId} compact/><p>Showing the {part.toLowerCase()} area.</p></div>}
        {mode==="custom"&&editing && <div className="exercise-picker">{visible.map(e=><label key={e.id}><input type="checkbox" checked={plan.some(p=>p.id===e.id)}
          onChange={ev=>toggleExercise(e.id,ev.target.checked)}/> {e.name}</label>)}</div>}
        <div className="exercise-list">{plan.filter(e=>visibleIds.has(e.id)||e.id.startsWith("custom-")).map(e=><article key={e.id}>
          <span className="exercise-number">{plan.findIndex(p=>p.id===e.id)+1}</span>
          <div><button type="button" className="exercise-name-button" onClick={()=>{setPhotoPart(exercisePart(e));heroRef.current?.scrollIntoView({behavior:"smooth",block:"start"});}}> {e.name} · View area</button><p>{e.area} · {e.sets} sets × {(isTimed(e.id)||e.mode==="time")?e.seconds+"s":e.reps+" reps"}</p>
            {editId===e.id && <ExerciseEditor key={e.id} entry={e} onCancel={()=>setEditId(null)}
              onSave={entry=>{customize(plan.map(p=>p.id===entry.id?entry:p));setEditId(null);}}/>}
          </div>
          {mode==="custom"&&<button type="button" onClick={()=>setEditId(editId===e.id?null:e.id)}>{editId===e.id?"Close":"Edit sets & reps"}</button>}
          <button onClick={()=>start(e.id)}>Start here</button>{mode==="custom"&&<button type="button" className="exercise-remove-button" onClick={()=>toggleExercise(e.id,false)}>Remove</button>}
        </article>)}</div>
        {mode==="custom"&&editing&&<form className="workout-custom-exercise" onSubmit={addCustomExercise}><strong>Add your own exercise</strong><input aria-label="Exercise name" maxLength={80} required value={customName} onChange={e=>setCustomName(e.target.value)} placeholder="Exercise name"/><select aria-label="Exercise area" value={customArea} onChange={e=>setCustomArea(e.target.value)}>{["Full body",...bodyParts].map(area=><option key={area}>{area}</option>)}</select><select aria-label="Target type" value={customMode} onChange={e=>setCustomMode(e.target.value)}><option value="reps">Repetitions</option><option value="time">Seconds</option></select><input aria-label="Exercise target" type="number" min={customMode==="time"?10:1} max={customMode==="time"?180:50} value={customTarget} onChange={e=>setCustomTarget(Number(e.target.value))}/><button type="submit">Add exercise</button></form>}{!plan.length && <p>{mode==="default"?"Recovery day. Rest or preview another day.":"Add an exercise to build this custom plan."}</p>}
        {!!plan.length && !plan.some(e=>visibleIds.has(e.id)) && <p>No exercises for this body part on this day. Customize the day to add one.</p>}
        <div className="workout-recovery"><h3>Exercise recovery</h3><p>Removed exercises stay here so you can bring them back anytime.</p>{(data.removedExercises||[]).length?<div className="workout-saved-list">{data.removedExercises.slice().reverse().map(item=><article key={item.archiveId}><span><strong>{item.name}</strong><small>{item.routine} · {workoutDays[item.day]}</small></span><button type="button" onClick={()=>restoreExercise(item)}>Restore to plan</button></article>)}</div>:<p>No removed exercises.</p>}
          {(data.workoutTemplates||[]).length>0&&<div className="workout-saved-list"><h3>Saved plans</h3>{data.workoutTemplates.map(item=><article key={item.id}><span><strong>{item.name}</strong><small>{item.routine} · {item.entries.length} movements</small></span><button type="button" onClick={()=>loadTemplate(item)}>Use plan</button><button type="button" onClick={()=>removeTemplate(item.id)}>Move to recovery</button></article>)}</div>}
          {(data.removedTemplates||[]).length>0&&<div className="workout-saved-list"><h3>Removed plans</h3>{data.removedTemplates.map(item=><article key={item.archiveId}><span><strong>{item.name}</strong><small>{item.routine} · saved plan</small></span><button type="button" onClick={()=>restoreTemplate(item)}>Restore plan</button></article>)}</div>}
        </div>
      </section>
      <section className="studio-card"><h2>Session history</h2><p>{data.workouts.length} workouts logged on this device.</p>
        {[...data.workouts].reverse().slice(0,10).map(w=><p key={w.id}>{w.date} · {w.minutes} min · {workoutDays[w.day]}</p>)}</section>
      <p className="fitness-note">Move within a comfortable range. Stop if you feel pain or dizziness. Pelvic floor work includes full relaxation. Ask a clinician about symptoms or exercise restrictions. Photos show approximate body areas for reference. Front and back photos may feature different models. Photos by <a href="https://www.pexels.com/photo/man-standing-in-underwear-and-showing-off-muscles-26222781/" target="_blank" rel="noreferrer">Instituto Alpha Fitness</a> and <a href="https://www.pexels.com/photo/a-bodybuilder-showing-his-back-9105283/" target="_blank" rel="noreferrer">Wagner Robson</a> via Pexels.</p>
    </div></main>;
}
