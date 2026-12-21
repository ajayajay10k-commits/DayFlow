import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useHomeWorkout } from "./Context";
import { expandEntries, localDay, estimatedCalories, markSetComplete, jumpExercise } from "./logic";
import ExerciseDemo from "./ExerciseDemo";

export default function Player() {
  const {data,update,catalog,saveSession}=useHomeWorkout();
  const navigate=useNavigate();
  const [player,setPlayer]=useState(()=>data.draft);
  const [running,setRunning]=useState(false);
  const [full,setFull]=useState(false);
  const [saving,setSaving]=useState(false);
  const [saved,setSaved]=useState(false);
  const [error,setError]=useState("");
  const state=useRef(player), last=useRef(0), savingRef=useRef(false);
  state.current=player;
  const exercises=useMemo(()=>catalog.filter(x=>x.kind==="exercise"),[catalog]);
  const sets=useMemo(()=>player?expandEntries(player.entries,player.exercises?.length?player.exercises:exercises):[],[player?.entries,exercises]);
  const current=sets[player?.index];
  const checkpoint=p=>update({draft:{...p,running:false}});
  const change=p=>{state.current=p;setPlayer(p);checkpoint(p);};
  const cue=()=>{
    if(data.settings.sound) {
      try {const ctx=new AudioContext(),o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(ctx.destination);g.gain.value=.04;o.frequency.value=660;o.start();o.stop(ctx.currentTime+.12);o.onended=()=>ctx.close();} catch {}
    }
  };
  const move=(complete=false)=>{
    const p=state.current;if(!p)return;
    const set=sets[p.index];
    const next=complete?markSetComplete(p,sets):p;
    if(p.index>=sets.length-1) {
      setRunning(false);change({...next,phase:"complete",remaining:0});return;
    }
    if(set?.rest>0) change({...next,phase:"rest",remaining:set.rest,repsDone:0});
    else change({...next,index:p.index+1,phase:"exercise",remaining:sets[p.index+1].seconds,repsDone:0});
    cue();
  };
  const jump=(direction,complete=false)=>{
    const p=state.current;
    const next=complete?markSetComplete(p,sets,true):p;
    const result=jumpExercise(next,sets,direction);
    if(result.phase==="complete"||direction<0)setRunning(false);
    change(result);cue();
  };
  const afterRest=()=>{
    const p=state.current,index=Math.min(p.index+1,sets.length-1);
    change({...p,index,phase:"exercise",remaining:sets[index].seconds,repsDone:0});cue();
  };
  const tickRef=useRef(null);
  tickRef.current=()=>{
    const now=Date.now(),delta=Math.floor((now-last.current)/1000);
    if(delta<1)return;
    last.current+=delta*1000;
    const p=state.current;if(!p||p.phase==="complete")return;
    const next={...p,remaining:Math.max(0,p.remaining-delta),elapsed:p.elapsed+delta};
    state.current=next;setPlayer(next);
    if(next.remaining===0) {if(next.phase==="rest")afterRest();else move(true);}
    else if(Math.floor(next.elapsed/5)!==Math.floor(p.elapsed/5))checkpoint(next);
  };
  useEffect(()=>{
    if(!running)return;
    last.current=Date.now();
    const timer=setInterval(()=>tickRef.current(),200);
    return ()=>clearInterval(timer);
  },[running]);
  useEffect(()=>{
    if(!full)return;
    const onKey=e=>{if(e.key==="Escape")setFull(false);};
    window.addEventListener("keydown",onKey);return ()=>window.removeEventListener("keydown",onKey);
  },[full]);
  useEffect(()=>{
    if(!running||!data.settings.voice||!window.speechSynthesis||!current)return;
    const utterance=new SpeechSynthesisUtterance(player.phase==="rest"?"Rest":current.exercise.name);
    window.speechSynthesis.speak(utterance);
    return ()=>window.speechSynthesis.cancel();
  },[running,player?.index,player?.phase,data.settings.voice]);
  const finish=async()=>{
    const p=state.current;
    if(savingRef.current||saved||!p?.done.length)return;
    savingRef.current=true;setSaving(true);setError("");
    try {
      const all=p.done.length===p.entries.length;
      await saveSession({clientId:p.id,programId:p.programId,name:p.name,dayKey:localDay(),
        seconds:Math.max(1,p.elapsed),exercisesCompleted:p.done.length,weight:data.profile.weight,
        challengeId:all?p.challengeId:null,challengeDay:all?p.challengeDay:null});
      setSaved(true);update({draft:null});setFull(false);
    } catch(e){setError(e.message);}
    finally {savingRef.current=false;setSaving(false);}
  };
  if(!player)return <section className="hw-panel"><h2>No workout in progress</h2><button onClick={()=>navigate("/home-workout")}>Back to training</button></section>;
  if(player.phase==="complete") return <section className="hw-panel hw-complete">
    <p className="hw-eyebrow">{saved?"SAVED":"SESSION FINISHED"}</p><h2>{saved?"Workout saved":"Workout complete"}</h2>
    <p>{Math.ceil(player.elapsed/60)} min · {player.done.length} of {player.entries.length} exercises completed</p>
    <p>Estimated calories · {estimatedCalories(player.elapsed,data.profile.weight)}</p>
    {!player.done.length && <p>No completed exercises to record.</p>}
    {error && <p role="alert">{error}</p>}
    {!saved&&player.done.length>0 && <button className="hw-primary" disabled={saving} onClick={finish}>{saving?"Saving…":"Save workout"}</button>}
    {(saved||!player.done.length) && <button className="hw-primary" onClick={()=>{update({draft:null});navigate("/home-workout");}}>Back to training</button>}
  </section>;
  if(!current)return <section className="hw-panel"><p>This workout contains an unavailable exercise.</p><button onClick={()=>{update({draft:null});navigate("/home-workout");}}>Return to training</button></section>;
  const toggle=()=>{if(running){tickRef.current();setRunning(false);checkpoint(state.current);}else setRunning(true);};
  const restart=()=>{setRunning(false);change({...player,index:0,phase:"exercise",remaining:sets[0].seconds,elapsed:0,done:[],completedSets:[],repsDone:0});};
  return <section className={`hw-player hw-panel ${full?"hw-player-full":""}`}>
    <div className="hw-row"><p className="hw-eyebrow">{player.phase==="rest"?"RECOVERY":player.name}</p>
      <button onClick={()=>setFull(v=>!v)}>{full?"Exit full screen":"Full-screen mode"}</button></div>
    <div className="hw-progress"><span style={{width:`${(player.index+(player.phase==="rest"?1:0))/sets.length*100}%`}}/></div>
    <p>Exercise {current.exerciseIndex+1} of {player.entries.length} · Set {current.setIndex+1} of {current.sets}</p>
    <h2>{player.phase==="rest"?"Rest and breathe":current.exercise.name}</h2>
    <div className="hw-player-visual"><ExerciseDemo motion={current.exercise.motion} animate={running&&player.phase==="exercise"}/></div>
    <p>{player.phase==="rest"?"Recover before the next set.":current.exercise.tip}</p>
    <div className="hw-clock" aria-label="Time remaining">{Math.floor(player.remaining/60)}:{String(player.remaining%60).padStart(2,"0")}</div>
    {player.phase==="exercise"&&current.reps>0 && <div className="hw-row"><strong>Reps {player.repsDone} / {current.reps}</strong>
      <button disabled={!running} onClick={()=>{const n=player.repsDone+1;if(n>=current.reps)move(true);else change({...player,repsDone:n});}}>+ Rep</button></div>}
    <div className="hw-actions"><button className="hw-primary" onClick={toggle}>{running?"Pause":player.elapsed?"Resume":"Start"}</button>
      <button onClick={restart}>Restart</button>
      <button disabled={current.exerciseIndex===0} onClick={()=>jump(-1)}>Previous exercise</button>
      <button onClick={()=>jump(1)}>Skip exercise</button>
      <button onClick={()=>{if(player.phase==="rest")afterRest();else move(true);}}>{player.phase==="rest"?"End rest":"Complete set"}</button>
      <button onClick={()=>jump(1,true)}>Next exercise</button>
      <button onClick={()=>{setRunning(false);checkpoint(state.current);navigate("/home-workout");}}>Save & exit</button></div>
  </section>;
}
