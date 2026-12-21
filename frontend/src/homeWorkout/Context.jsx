import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { apiRequest, apiAvailable } from "../services/api";
import { mergeWorkspace, initialWorkspace } from "./logic";
import localCatalog from "./catalog.json";

const Context=createContext(null);
export function HomeWorkoutProvider({guest,account,children}) {
  const key=`dayflow-home-workout-v1:${account}`;
  const [data,setData]=useState(mergeWorkspace());
  const [catalog,setCatalog]=useState(localCatalog);
  const [sessions,setSessions]=useState([]);
  const [weights,setWeights]=useState([]);
  const [canManage,setCanManage]=useState(false);
  const [status,setStatus]=useState("loading");
  const [error,setError]=useState("");
  const [attempt,setAttempt]=useState(0);
  const pending=useRef(Promise.resolve());
  const latest=useRef(data);
  const timer=useRef(null);
  const dirty=useRef(false);
  const [saveState,setSaveState]=useState("saved");
  useEffect(()=>{
    let live=true;
    setStatus("loading");setError("");
    (async()=>{
      try {
        if(guest) {
          const saved=JSON.parse(sessionStorage.getItem(key)||"{}");
          if(!live)return;
          const merged=mergeWorkspace(saved.data||initialWorkspace);
          latest.current=merged;setData(merged);setSessions(saved.sessions||[]);setWeights(saved.weights||[]);
          setCatalog(localCatalog);setCanManage(false);
        } else {
          if(!apiAvailable()) throw Error("The workout service is unavailable. Please try again.");
          const [workspace,list]=await Promise.all([apiRequest("/api/home-workout/workspace"),apiRequest("/api/home-workout/catalog")]);
          if(!live)return;
          const merged=mergeWorkspace(workspace.data);
          latest.current=merged;setData(merged);setSessions(workspace.sessions);setWeights(workspace.weights);
          setCanManage(workspace.canManageCatalog);setCatalog(list.items);
        }
        setStatus("ready");
      } catch(e) {if(live){setError(e.message);setStatus("error");}}
    })();
    return ()=>{live=false;};
  },[guest,key,attempt]);
  const persist=useCallback(snapshot=>{
    if(guest) {
      try {
        const old=JSON.parse(sessionStorage.getItem(key)||"{}");
        sessionStorage.setItem(key,JSON.stringify({...old,data:snapshot}));
        if(latest.current===snapshot){dirty.current=false;setSaveState("saved");setError("");}
      } catch(e){setError(e.message);setSaveState("error");}
      return;
    }
    pending.current=pending.current.catch(()=>{}).then(async()=>{
      try {
        const body=JSON.stringify({data:snapshot});
        await apiRequest("/api/home-workout/workspace",{method:"PUT",body,keepalive:new Blob([body]).size<60000});
        if(latest.current===snapshot){dirty.current=false;setSaveState("saved");setError("");}
      } catch(e){setError(e.message);setSaveState("error");}
    });
  },[guest,key]);
  const update=useCallback(patch=>{
    const next={...latest.current,...(typeof patch==="function"?patch(latest.current):patch)};
    latest.current=next;dirty.current=true;setData(next);setSaveState("saving");
    clearTimeout(timer.current);
    if(guest) persist(next);
    else timer.current=setTimeout(()=>persist(next),650);
  },[persist,guest]);
  useEffect(()=>{
    const flush=()=>{clearTimeout(timer.current);if(dirty.current)persist(latest.current);};
    window.addEventListener("pagehide",flush);
    return ()=>{window.removeEventListener("pagehide",flush);flush();};
  },[persist]);
  const retry=()=>{clearTimeout(timer.current);setError("");setSaveState("saving");persist(latest.current);};
  const saveSession=async session=>{
    if(guest) {
      const old=JSON.parse(sessionStorage.getItem(key)||"{}");
      const list=old.sessions||[];
      const duplicate=list.find(s=>s.clientId===session.clientId || (session.challengeId&&s.challengeId===session.challengeId&&s.challengeDay===session.challengeDay));
      const result=duplicate||{...session,id:session.clientId,calories:Math.round(4*3.5*session.weight/200*session.seconds/60)};
      const next=duplicate?list:[result,...list];
      sessionStorage.setItem(key,JSON.stringify({...old,sessions:next}));setSessions(next);return result;
    }
    const {session:result}=await apiRequest("/api/home-workout/sessions",{method:"POST",body:JSON.stringify(session)});
    setSessions(old=>[result,...old.filter(s=>s.id!==result.id)]);return result;
  };
  const saveWeight=async(dayKey,kg)=>{
    let record;
    if(guest) {
      record={dayKey,kg};
      const old=JSON.parse(sessionStorage.getItem(key)||"{}");
      const next=[...(old.weights||[]).filter(w=>w.dayKey!==dayKey),record].sort((a,b)=>a.dayKey.localeCompare(b.dayKey));
      sessionStorage.setItem(key,JSON.stringify({...old,weights:next}));setWeights(next);
    } else {
      ({record}=await apiRequest(`/api/home-workout/weights/${dayKey}`,{method:"PUT",body:JSON.stringify({kg})}));
      setWeights(old=>[...old.filter(w=>w.dayKey!==dayKey),record].sort((a,b)=>a.dayKey.localeCompare(b.dayKey)));
    }
    return record;
  };
  const saveCatalog=async item=>{
    const result=await apiRequest(`/api/home-workout/catalog/${item.id}`,{method:"PUT",body:JSON.stringify({item})});
    setCatalog(old=>[...old.filter(x=>x.id!==item.id),result.item]);return result.item;
  };
  const archiveCatalog=async id=>{
    await apiRequest(`/api/home-workout/catalog/${id}`,{method:"DELETE"});
    setCatalog(old=>old.filter(x=>x.id!==id));
  };
  const value={data,update,catalog,sessions,weights,canManage,status,error,setError,saveState,retry,
    reload:()=>setAttempt(v=>v+1),saveSession,saveWeight,saveCatalog,archiveCatalog};
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useHomeWorkout(){return useContext(Context);}
