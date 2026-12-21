import { modelRegions, modelsForPart, resolveModel } from "../services/fitnessModels";
import { bodyParts } from "../services/fitness";

export function exercisePart(exercise) {
  return exercise.area.split(" · ").find(p=>bodyParts.includes(p))||"All";
}

export default function FitnessPhoto({part="All",modelId,compact=false,zoom=false}) {
  const model=resolveModel(part,modelId);
  const regions=modelRegions(model,part);
  let scale=1, left=0, top=0;
  if(zoom && regions.length) {
    const x0=Math.min(...regions.map(([x,y,w])=>x-w/2)), x1=Math.max(...regions.map(([x,y,w])=>x+w/2));
    const y0=Math.min(...regions.map(([x,y,w,h])=>y-h/2)), y1=Math.max(...regions.map(([x,y,w,h])=>y+h/2));
    scale=Math.min(2.5,85/Math.max(x1-x0,y1-y0));
    left=Math.min(0,Math.max(100-100*scale,50-(x0+x1)/2*scale));
    top=Math.min(0,Math.max(100-100*scale,50-(y0+y1)/2*scale));
  }
  const Frame=compact?"span":"figure";
  return <Frame className={`fitness-photo ${compact?"compact":""}`} style={{"--photo-ratio":model.ratio}}>
    <div className="fitness-photo-window" style={{aspectRatio:model.ratio}}>
      <div className="fitness-photo-layer" style={{width:`${scale*100}%`,height:`${scale*100}%`,left:`${left}%`,top:`${top}%`}}>
        <img src={model.src} alt={`${model.name}, ${model.view.toLowerCase()} view`}/>
        {regions.map(([x,y,w,h],i)=><span key={i} aria-hidden="true" className="photo-region"
          style={{left:`${x}%`,top:`${y}%`,width:`${w}%`,height:`${h}%`}}/>)}
      </div>
    </div>
    {!compact && <figcaption>{model.name} · {model.view} view{regions.length>0 ? ` · ${part} marked` : ""}</figcaption>}
  </Frame>;
}

export function ModelGallery({part,modelId,onSelect,onView}) {
  const models=modelsForPart(part);
  const selected=resolveModel(part,modelId);
  return <section className="studio-card model-gallery">
    <h2>Fitness models</h2>
    <p>{part==="All"?"Choose any photo to preview it above.":`Models with a view of ${part.toLowerCase()}. Choose one to preview it above.`}</p>
    <div className="model-gallery-grid">{models.map(model=><button type="button" key={model.id}
      className={`model-card ${selected.id===model.id?"selected":""}`} aria-pressed={selected.id===model.id}
      onClick={()=>onSelect(model.id)}>
      <FitnessPhoto part={part} modelId={model.id} compact/>
      <strong>{model.name}</strong><span>{model.view} view{selected.id===model.id?" · Selected":""}</span>
    </button>)}</div>
    <button type="button" className="photo-zoom-button" onClick={onView}>View selected photo</button>
    {part!=="All" && <p className="photo-note">Outlined areas are approximate surface landmarks. Pelvic floor muscles are internal.</p>}
    <p className="photo-note">Photos via Pexels. {models.map((model,i)=><span key={model.id}>{i>0?" · ":""}<a href={model.url} target="_blank" rel="noreferrer">{model.credit}</a></span>)}</p>
  </section>;
}
