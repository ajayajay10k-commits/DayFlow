import { useState } from "react";
import { filterFitnessExercises, fitnessAreas, fitnessExerciseCatalog, findFitnessExercise } from "../services/fitnessExercisePicker";

export function ExerciseNameField({value,onChange,label}) {
  const [custom,setCustom]=useState(()=>!findFitnessExercise(value));
  const selected=custom?"__custom":findFitnessExercise(value)?.name||"__custom";
  return <div className="exercise-name-field">
    <label>{label}<select value={selected} onChange={e=>{
      const v=e.target.value;
      setCustom(v==="__custom");onChange(v==="__custom"?"":v);
    }}>
      {fitnessExerciseCatalog.map(x=><option key={x.name} value={x.name}>{x.name}</option>)}
      <option value="__custom">Custom exercise</option>
    </select></label>
    {custom&&<label>Custom exercise name<input value={value} maxLength={100} required
      onChange={e=>onChange(e.target.value)} placeholder="Enter exercise name"/></label>}
  </div>;
}

export default function FitnessExercisePicker({onAdd,existing}) {
  const [query,setQuery]=useState(""),[area,setArea]=useState("All"),[selected,setSelected]=useState(""),[custom,setCustom]=useState("");
  const [message,setMessage]=useState("");
  const options=filterFitnessExercises(query,area);
  const add=()=>{
    const name=(selected==="__custom"?custom:selected).trim();
    if(!name){setMessage("Choose an exercise or enter a custom name.");return;}
    if(existing.some(s=>s.name?.trim().toLowerCase()===name.toLowerCase())){setMessage("This exercise is already in the habit.");return;}
    onAdd(name);setSelected("");setCustom("");setQuery("");setArea("All");setMessage("");
  };
  const preventSubmit=e=>{if(e.key==="Enter"){e.preventDefault();}};
  return <fieldset className="fitness-exercise-picker">
    <legend>Select exercises</legend>
    <p>Choose from the exercise library or add your own.</p>
    <div className="form-grid">
      <label>Search exercises<input value={query} onKeyDown={preventSubmit} onChange={e=>{setQuery(e.target.value);setSelected("");setMessage("");}} placeholder="Search by name"/></label>
      <label>Body area<select value={area} onChange={e=>{setArea(e.target.value);setSelected("");setMessage("");}}>
        {["All",...fitnessAreas].map(a=><option key={a}>{a}</option>)}
      </select></label>
    </div>
    <label>Exercise<select value={selected} onChange={e=>{setSelected(e.target.value);setMessage("");}}>
      <option value="">Choose an exercise</option>
      {options.map(x=><option key={x.name} value={x.name}>{x.name} · {x.areas.join(", ")}</option>)}
      <option value="__custom">Custom exercise</option>
    </select></label>
    {selected==="__custom"&&<label>Custom exercise name<input value={custom} maxLength={100}
      onKeyDown={preventSubmit} onChange={e=>setCustom(e.target.value)} placeholder="Enter exercise name"/></label>}
    {selected&&selected!=="__custom"&&<small>{findFitnessExercise(selected)?.tip}</small>}
    <button type="button" className="secondary-button" onClick={add} disabled={!selected}>Add exercise</button>
    {message&&<p role="alert">{message}</p>}
  </fieldset>;
}
