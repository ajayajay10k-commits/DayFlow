import { useState } from "react";
import { useHomeWorkout } from "./Context";

const motions=["jack","pushup","incline","squat","rotation","wrist","side","hip","cossack","plank","bridge","lunge","march","arms","triceps","bird","back","deadbug","crunch","sideplank","hinge","stretch","calf"];
export default function CatalogManager() {
  const {catalog,saveCatalog,archiveCatalog}=useHomeWorkout();
  const [edit,setEdit]=useState(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  const [raw,setRaw]=useState("");
  const exercises=catalog.filter(x=>x.kind==="exercise").sort((a,b)=>a.order-b.order);
  const open=item=>{setEdit({...item});setRaw(JSON.stringify(item,null,2));setMessage("");};
  const create=()=>open({id:crypto.randomUUID(),kind:"exercise",order:exercises.length?Math.max(...exercises.map(e=>e.order))+1:0,
    name:"",areas:["Full Body"],motion:"stretch",reps:0,seconds:30,tip:""});
  const patch=(k,v)=>setEdit(old=>({...old,[k]:v}));
  const save=async e=>{
    e.preventDefault();setBusy(true);setMessage("");
    try {
      const item=edit.kind==="exercise"?edit:JSON.parse(raw);
      await saveCatalog({...item,id:edit.id,kind:edit.kind});
      setEdit(null);setMessage("Catalog item saved.");
    } catch(err){setMessage(err.message);}finally{setBusy(false);}
  };
  const reorder=async(i,d)=>{
    const a=exercises[i],b=exercises[i+d];if(!b)return;
    setBusy(true);
    try {await saveCatalog({...a,order:b.order});await saveCatalog({...b,order:a.order});setMessage("Exercise order saved.");}
    catch(err){setMessage(err.message);}finally{setBusy(false);}
  };
  const remove=async item=>{
    if(!window.confirm(`Archive ${item.name}?`))return;
    setBusy(true);
    try {await archiveCatalog(item.id);setEdit(null);setMessage("Catalog item archived.");}
    catch(err){setMessage(err.message);}finally{setBusy(false);}
  };
  return <section className="hw-panel"><h2>Catalog management</h2>
    <button disabled={busy} onClick={create}>Add exercise</button>
    {message&&<p role="status">{message}</p>}
    {edit&&<form className="hw-form" onSubmit={save}>
      <h3>{edit.name||"New exercise"}</h3>
      {edit.kind==="exercise"?<>
        <label>Name<input required maxLength={191} value={edit.name} onChange={e=>patch("name",e.target.value)}/></label>
        <label>Body areas, separated by commas<input required value={edit.areas.join(",")} onChange={e=>patch("areas",e.target.value.split(",").map(s=>s.trim()))}/></label>
        <label>Demonstration<select value={edit.motion} onChange={e=>patch("motion",e.target.value)}>{motions.map(m=><option key={m}>{m}</option>)}</select></label>
        <label>Instructions<textarea required maxLength={500} value={edit.tip} onChange={e=>patch("tip",e.target.value)}/></label>
        <div className="hw-fields"><label>Reps (0 for timed)<input type="number" min="0" max="100" value={edit.reps} onChange={e=>patch("reps",Number(e.target.value))}/></label>
          <label>Seconds<input type="number" min="5" max="600" value={edit.seconds} onChange={e=>patch("seconds",Number(e.target.value))}/></label></div>
      </>:<label>Catalog data<textarea rows="18" value={raw} onChange={e=>setRaw(e.target.value)}/></label>}
      <div className="hw-actions"><button className="hw-primary" disabled={busy}>Save</button><button type="button" onClick={()=>setEdit(null)}>Cancel</button></div>
    </form>}
    <h3>Exercises</h3><div className="hw-list">{exercises.map((x,i)=><article key={x.id}><strong>{x.name}</strong>
      <div className="hw-actions"><button disabled={busy||!i} onClick={()=>reorder(i,-1)}>Up</button>
      <button disabled={busy||i===exercises.length-1} onClick={()=>reorder(i,1)}>Down</button>
      <button disabled={busy} onClick={()=>open(x)}>Edit</button><button disabled={busy} onClick={()=>remove(x)}>Archive</button></div>
    </article>)}</div>
    <h3>Programs and challenges</h3><div className="hw-list">{catalog.filter(x=>x.kind!=="exercise").map(x=><article key={x.id}>
      <strong>{x.name}</strong><div className="hw-actions"><button onClick={()=>open(x)}>Edit data</button><button onClick={()=>remove(x)}>Archive</button></div>
    </article>)}</div>
    <button onClick={()=>open({id:crypto.randomUUID(),kind:"program",order:200,name:"",level:"Beginner",category:"Full Body",description:"",goal:"Full Body",minutes:10,entries:[]})}>Add program</button>
    <button onClick={()=>open({id:crypto.randomUUID(),kind:"challenge",order:200,name:"",description:"",days:28,programIds:[]})}>Add challenge</button>
  </section>;
}
