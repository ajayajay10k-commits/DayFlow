import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useApp } from "../context/AppContext";
import { exerciseLabel, finishExerciseSet, initialExercise, newExerciseStep, normalizeExercise } from "../services/exerciseHabit";
import { findFitnessExercise } from "../services/fitnessExercisePicker";
import ExerciseDemo from "./ExerciseDemo";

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
  const [soundEnabled,setSoundEnabled]=useState(false);
  const audioContext=useRef(null);
  const current=useRef(step);
  current.current=step;
  const lastSpoken=useRef("");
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
      if(remaining===0) {
        const next=finishExerciseSet({...p,remaining:0},config);
        change(next);
        if(next.phase==="complete"||(next.phase==="work"&&config.mode==="reps"))setRunning(false);
      } else change({...p,remaining});
    },200);
    return ()=>clearInterval(timer);
  },[running,step.phase,step.set,config.mode,config.sets,config.rest,config.seconds]);
  useEffect(()=>{
    if(!soundEnabled||!running||step.phase==="complete"||(step.phase==="work"&&config.mode==="reps"))return;
    const spokenKey=`${step.phase}:${step.remaining}`;
    if(step.remaining>0&&lastSpoken.current!==spokenKey){
      lastSpoken.current=spokenKey;
      // Android browsers can fail to speak timer updates; play a short Web Audio tone too.
      try {
        const context=audioContext.current;
        if(context && context.state!=="closed") {
          const oscillator=context.createOscillator(),gain=context.createGain();
          oscillator.type="sine";oscillator.frequency.value=step.phase==="rest"?520:760;
          gain.gain.setValueAtTime(0.0001,context.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.08,context.currentTime+0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001,context.currentTime+0.13);
          oscillator.connect(gain);gain.connect(context.destination);
          oscillator.start();oscillator.stop(context.currentTime+0.14);
        }
      } catch {}
      if("speechSynthesis" in window){
        window.speechSynthesis.cancel();
        const cue=new SpeechSynthesisUtterance(String(step.remaining));
        cue.rate=1.15;cue.pitch=1;cue.volume=0.8;
        window.speechSynthesis.speak(cue);
      }
    }
    return ()=>{if("speechSynthesis" in window)window.speechSynthesis.cancel();};
  },[soundEnabled,running,step.phase,step.remaining,config.mode]);
  const advance=()=>{
    if("speechSynthesis" in window)window.speechSynthesis.cancel();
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
          :`${step.reps} / ${config.reps} reps`}</div>
        <div className="exercise-actions">
          <button className="primary-button" onClick={()=>setRunning(v=>!v)}>{running?"Pause":
            step.phase==="work"&&step.reps===0&&(config.mode==="reps"||step.remaining===config.seconds)?"Start":"Resume"}</button>
          <button className="secondary-button" aria-pressed={soundEnabled} onClick={()=>{
            if(!soundEnabled){
              try {const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(AudioContextClass&&!audioContext.current)audioContext.current=new AudioContextClass();audioContext.current?.resume();}
              catch {}
            } else if("speechSynthesis" in window)window.speechSynthesis.cancel();
            setSoundEnabled(v=>!v);
          }}>{soundEnabled?"🔊 Sound counting on":"🔇 Enable sound count"}</button>
          {step.phase==="work"&&config.mode==="reps"&&<button className="secondary-button" disabled={!running} onClick={()=>{
            const p=current.current,n=p.reps+1;
            if(n>=config.reps)advance();else change({...p,reps:n});
          }}>+ Rep</button>}
          <button className="secondary-button" onClick={advance}>{step.phase==="rest"?"Skip rest":"Finish set"}</button>
          <button className="secondary-button" onClick={()=>{setRunning(false);if("speechSynthesis" in window)window.speechSynthesis.cancel();change(newExerciseStep(config));}}>Restart</button>
        </div>
        <small>Close to pause. You can resume in this tab. Sound counting reads the timer seconds aloud when enabled.</small>
      </>}
    </section>
  </div>,document.body);
}
