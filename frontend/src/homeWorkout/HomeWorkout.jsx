import { Component, useEffect, useState } from "react";
import { NavLink, Route, Routes, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../context/AppContext";
import Header from "../components/Header";
import { HomeWorkoutProvider, useHomeWorkout } from "./Context";
import { Training, Discover, Report, WorkoutSettings } from "./Pages";
import { Builder, WorkoutDetails, ChallengeDetails } from "./Workouts";
import Player from "./Player";
import { localDay } from "./logic";
import "../styles/homeWorkout.css";

const tabs=[["","Training"],["discover","Discover"],["report","Report"],["settings","Settings"]];
function Module() {
  const {status,error,saveState,retry,reload,data,setError}=useHomeWorkout();
  const navigate=useNavigate(),[params]=useSearchParams();
  const {pathname}=useLocation();
  useEffect(()=>{window.scrollTo({top:0,behavior:"instant"});},[pathname]);
  const [query,setQuery]=useState(params.get("q")||"");
  useEffect(()=>{setQuery(params.get("q")||"");},[params]);
  useEffect(()=>{
    if(status!=="ready"||!data.settings.reminders)return;
    const check=()=>{
      const now=new Date(),time=`${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
      const key="dayflow-workout-reminder:"+localDay();
      if(time===data.settings.reminderTime && "Notification" in window && Notification.permission==="granted" && !sessionStorage.getItem(key)) {
        new Notification("DayFlow workout reminder",{body:"Your planned workout is ready when you are."});sessionStorage.setItem(key,"1");
      }
    };
    check();const id=setInterval(check,15000);return ()=>clearInterval(id);
  },[status,data.settings]);
  const search=e=>{e.preventDefault();navigate("/home-workout/discover?q="+encodeURIComponent(query.trim()));};
  return <main className="main-content"><Header title="Home Workout"/>
    <div className="dashboard-content hw-module">
      <header className="hw-header"><div><p className="hw-eyebrow">DAYFLOW TRAINING</p><h1>Home Workout</h1></div>
        <form className="hw-search" onSubmit={search}><input aria-label="Search workouts and plans" placeholder="Search workouts and plans" value={query} onChange={e=>setQuery(e.target.value)}/>
          <button className="hw-primary">Search</button></form></header>
      <nav className="hw-nav" aria-label="Home Workout navigation">{tabs.map(([path,label])=><NavLink key={label} end={!path}
        to={"/home-workout"+(path?"/"+path:"")}>{label}</NavLink>)}</nav>
      {status==="loading"&&<p role="status">Loading your workout workspace…</p>}
      {status==="error"&&<section className="hw-panel"><p role="alert">{error}</p><button onClick={reload}>Try again</button></section>}
      {status==="ready"&&<>
        {saveState==="saving"&&<small role="status">Saving workout changes…</small>}
        {saveState==="error"&&<p role="alert">Changes could not be saved. <button onClick={retry}>Retry</button></p>}
        <Routes>
          <Route index element={<Training/>}/>
          <Route path="discover" element={<Discover/>}/>
          <Route path="report" element={<Report/>}/>
          <Route path="settings" element={<WorkoutSettings/>}/>
          <Route path="builder" element={<Builder key="new"/>}/>
          <Route path="builder/:id" element={<BuilderRoute/>}/>
          <Route path="workout/:id" element={<WorkoutDetails/>}/>
          <Route path="challenge/:id" element={<ChallengeDetails/>}/>
          <Route path="player" element={<Player/>}/>
          <Route path="*" element={<p>Page not found. <button onClick={()=>navigate("/home-workout")}>Training</button></p>}/>
        </Routes>
      </>}
    </div>
  </main>;
}
function BuilderRoute() {
  const {pathname}=window.location;
  return <Builder key={pathname}/>;
}
class WorkoutBoundary extends Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render() {
    if(this.state.failed)return <main className="main-content"><section className="hw-module hw-panel">
      <h2>Home Workout could not open</h2><p>Please try opening the workout screen again.</p>
      <button onClick={()=>this.setState({failed:false})}>Try again</button>
    </section></main>;
    return this.props.children;
  }
}
export default function HomeWorkout() {
  const {isGuest,user}=useApp();
  const account=isGuest?"guest":user?.id||"local";
  return <WorkoutBoundary><HomeWorkoutProvider key={account} guest={isGuest} account={account}><Module/></HomeWorkoutProvider></WorkoutBoundary>;
}
