import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useApp } from "../context/AppContext";
import { exerciseLabel, finishExerciseSet, initialExercise, newExerciseStep, normalizeExercise } from "../services/exerciseHabit";
import { findFitnessExercise } from "../services/fitnessExercisePicker";
import ExerciseDemo from "./ExerciseDemo";
import { unlockTimerSound, timerSound } from "../services/timerSound";

export default function ExerciseRunner({habit,subtask,date,onClose,onComplete}) {
  const {user,isGuest}=useApp();
  const config=normalizeExercise(subtask.exercise||initialExercise(subtask.name));
  const key=`dayflow-exercise:${isGuest?"guest":user?.id||"local"}:${habit.id}:${subtask.id}:${date}`;
  const [step,setStep]=useState(()=>{
    try {
      const saved=JSON.parse(sessionStorage.getItem(key)||"null");
      const signature=JSON.stringify(config);
      const previous=saved?.step||saved;
      const valid=(!saved?.signature||saved.signature===signature) && Number.isInteger(previous?.set) &&
        previous.set>=1 && previous.set<=config.sets &&
        ["work","rest","complete"].includes(previous.phase) &&
        Number.isFinite(previous.remaining) && previous.remaining>=0 &&
        Number.isFinite(previous.reps) && previous.reps>=0;
      return valid?previous:newExerciseStep(config);
    } catch {return newExerciseStep(config);}
  });
  const [running,setRunning]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState("");
  const [soundEnabled,setSoundEnabled]=useState(true);
  const audioContextRef=useRef(null);
  const playCue=()=>{
    if(!soundEnabled)return;
    try {
      const AudioContextClass=window.AudioContext||window.webkitAudioContext;
      if(!AudioContextClass)return;
      const context=audioContextRef.current||new AudioContextClass();
      audioContextRef.current=context;
      if(context.state==="suspended")void context.resume();
      const oscillator=context.createOscillator(),gain=context.createGain();
      oscillator.type="sine";oscillator.frequency.value=880;
      gain.gain.setValueAtTime(0.0001,context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.14,context.currentTime+0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001,context.currentTime+0.22);
      oscillator.connect(gain);gain.connect(context.destination);
      oscillator.start();oscillator.stop(context.currentTime+0.24);
    } catch {}
  };
  const cueRef=useRef(playCue);cueRef.current=playCue;
  const current=useRef(step);
  current.current=step;
  const motion=findFitnessExercise(subtask.name)?.motion;
  const change=next=>{current.current=next;setStep(next);};
  useEffect(()=>{
    try {sessionStorage.setItem(key,JSON.stringify({signature:JSON.stringify(config),step}));} catch {}
  },[key,step,config.mode,config.sets,config.reps,config.seconds,config.rest]);
  useEffect(()=>{
    if(!running||step.phase==="complete"||(step.phase==="work"&&config.mode==="reps"))return;
    const deadline=Date.now()+current.current.remaining*1000;
    const timer=setInterval(()=>{
      const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
      const p=current.current;
      if(remaining===p.remaining)return;
      timerSound(p.remaining,remaining);
      if(remaining===0) {
        cueRef.current();
        const next=finishExerciseSet({...p,remaining:0},config);
        change(next);
        if(next.phase==="complete"||(next.phase==="work"&&config.mode==="reps"))setRunning(false);
      } else change({...p,remaining});
    },200);
    return ()=>clearInterval(timer);
  },[running,step.phase,step.set,config.mode,config.sets,config.rest,config.seconds]);
  const advance=()=>{
    const next=finishExerciseSet(current.current,config);
    change(next);
    if(next.phase==="complete"||(next.phase==="work"&&config.mode==="reps"))setRunning(false);
  };
  const complete=async()=>{
    if(saving)return;
    setSaving(true);setError("");
    try {await onComplete();try {sessionStorage.removeItem(key);} catch {} onClose();}
    catch(e){setError(e.message||"Could not save completion. Try again.");}
    finally{setSaving(false);}
  };
  return createPortal(<div className="modal-backdrop exercise-backdrop" role="presentation">
    <section className="modal exercise-runner" role="dialog" aria-modal="true" aria-labelledby="exercise-runner-title">
      <div className="modal-header"><div><p className="eyebrow">Exercise</p><h2 id="exercise-runner-title">{subtask.name}</h2></div>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close exercise">×</button></div>
      <p>{exerciseLabel(config)}</p>
      {step.phase==="complete"?<>
        <h3>All sets complete</h3><p>Save this exercise to update your habit progress.</p>
        {error&&<p role="alert" className="form-error">{error}</p>}
        <button className="primary-button" disabled={saving} onClick={complete}>{saving?"Saving…":"Mark exercise done"}</button>
      </>:<>
        {motion&&<div className="exercise-visual"><ExerciseDemo motion={motion} animate={running&&step.phase==="work"}/></div>}
        <p role="status">{step.phase==="rest"?"Rest":`Set ${step.set} of ${config.sets}`}</p>
        <div className="exercise-clock">{step.phase==="rest"||config.mode==="time"
          ?`${Math.floor(step.remaining/60)}:${String(step.remaining%60).padStart(2,"0")}`
          :`${step.reps} / ${config.reps*(config.perSide?2:1)} reps`}</div>
        {step.phase==="work"&&config.perSide&&<p>{(config.mode==="time"?step.remaining>config.seconds:step.reps<config.reps)?"First side":"Second side"} · {config.mode==="time"?config.seconds+" seconds":config.reps+" reps"} per side</p>}
        <div className="exercise-actions">
<<<<<<< HEAD
          <button className="primary-button" onClick={()=>{unlockTimerSound();setRunning(v=>!v);}}>{running?"Pause":
=======
          <button className="secondary-button" type="button" onClick={()=>setSoundEnabled(v=>!v)}>{soundEnabled?"Sound on":"Sound off"}</button>
          <button className="primary-button" onClick={()=>{if(!running)playCue();setRunning(v=>!v);}}>{running?"Pause":
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
            step.phase==="work"&&step.reps===0&&(config.mode==="reps"||step.remaining===config.seconds)?"Start":"Resume"}</button>
          {step.phase==="work"&&config.mode==="reps"&&<button className="secondary-button" disabled={!running} onClick={()=>{
            const p=current.current,n=p.reps+1;
            if(n>=config.reps*(config.perSide?2:1))advance();else change({...p,reps:n});
          }}>+ Rep</button>}
          <button className="secondary-button" onClick={advance}>{step.phase==="rest"?"Skip rest":"Finish set"}</button>
          <button className="secondary-button" onClick={()=>{setRunning(false);change(newExerciseStep(config));}}>Restart</button>
        </div>
        <small>Close to pause. You can resume in this tab.</small>
      </>}
    </section>
  </div>,document.body);
}
