import { useEffect, useState } from "react";

const standing={
 h:[110,24],n:[110,41],s:[92,48],S:[128,48],e:[84,74],E:[136,74],w:[80,99],W:[140,99],
 p:[98,93],P:[122,93],k:[96,125],K:[124,125],a:[94,156],A:[126,156],f:[86,160],F:[134,160]
};
const pose=patch=>({...standing,...patch});
const squat=pose({h:[96,48],n:[99,64],s:[85,68],S:[112,68],e:[77,82],E:[130,72],w:[66,91],W:[148,77],
 p:[85,105],P:[108,105],k:[117,120],K:[137,120],a:[91,156],A:[124,156],f:[82,160],F:[140,160]});
const floor=pose({h:[43,92],n:[58,100],s:[66,105],S:[70,102],e:[75,129],E:[80,127],w:[61,153],W:[87,151],
 p:[119,111],P:[122,109],k:[147,128],K:[148,125],a:[177,151],A:[178,149],f:[189,154],F:[190,152]});
const prone=pose({h:[40,130],n:[57,132],s:[68,135],S:[71,132],e:[82,149],E:[86,148],w:[66,153],W:[92,152],
 p:[122,136],P:[125,134],k:[153,140],K:[156,137],a:[181,149],A:[183,146],f:[194,151],F:[194,148]});
const supine=pose({h:[39,140],n:[57,142],s:[69,142],S:[71,138],e:[87,148],E:[88,141],w:[104,150],W:[106,143],
 p:[121,142],P:[123,138],k:[151,115],K:[153,112],a:[171,151],A:[174,148],f:[186,153],F:[187,150]});
const up=pose({e:[75,42],E:[145,42],w:[84,16],W:[136,16]});
const spread=pose({e:[67,48],E:[153,48],w:[43,48],W:[177,48]});
const poses={
 squat:[standing,squat],cossack:[standing,{...squat,k:[74,118],a:[53,155],f:[43,160]}],
 pushup:[{...floor,e:[70,126],E:[78,124],w:[64,151],W:[84,149]},
 {...floor,h:[42,130],n:[58,135],s:[68,138],S:[71,135],e:[88,143],E:[91,141],w:[65,151],W:[85,149],p:[120,139],P:[124,137],k:[150,145],K:[153,142],a:[180,152],A:[182,149]}],
 incline:[floor,{...floor,h:[43,113],n:[58,120],s:[66,124],S:[70,121],e:[79,136],E:[84,133],w:[62,151],W:[87,149],p:[120,129],P:[123,127]}],
 plank:[floor,floor],sideplank:[floor,{...floor,p:[119,98],P:[122,96]}],
 bridge:[supine,{...supine,p:[119,111],P:[121,108],k:[151,109],K:[153,106]}],
 lunge:[standing,{...squat,k:[120,120],K:[151,129],a:[99,156],A:[169,155],f:[89,160],F:[182,158]}],
 jack:[standing,{...up,k:[79,126],K:[141,126],a:[61,156],A:[159,156],f:[49,160],F:[170,160]}],
 arms:[standing,spread],stretch:[standing,up],triceps:[{...up,e:[86,38],E:[134,38]},{...up,e:[86,38],E:[134,38],w:[101,48],W:[119,48]}],
 rotation:[standing,{...spread,s:[99,48],S:[119,48],e:[84,62],E:[138,55],w:[72,72],W:[155,60]}],
 wrist:[standing,{...standing,w:[99,67],W:[120,67],e:[85,77],E:[135,77]}],
 side:[standing,{...up,h:[91,26],n:[96,43],s:[80,52],S:[116,46],e:[67,35],E:[134,24],w:[78,10],W:[127,5]}],
 hip:[standing,{...standing,k:[96,125],K:[143,124],A:[155,150],F:[165,153]}],
 march:[standing,{...standing,K:[143,95],A:[137,126],F:[145,132],e:[78,67],w:[94,76]}],
 hinge:[standing,{...standing,h:[143,54],n:[132,68],s:[116,72],S:[145,73],p:[93,99],P:[115,99],e:[104,94],E:[135,95],w:[98,115],W:[129,116]}],
 calf:[standing,{...standing,a:[94,148],A:[126,148],f:[84,160],F:[136,160],p:[98,85],P:[122,85],k:[96,117],K:[124,117],h:[110,16],n:[110,33]}],
 bird:[floor,{...floor,w:[39,95],W:[86,151],a:[187,106],f:[200,103]}],
 back:[prone,{...prone,s:[68,128],S:[71,125],e:[81,138],E:[86,137],w:[65,122],W:[99,121]}],
 deadbug:[supine,{...supine,e:[77,115],w:[65,91],k:[156,123],a:[181,143]}],
 crunch:[supine,{...supine,h:[54,119],n:[69,126],s:[78,132],S:[81,128]}]
};
const links=[["n","s"],["n","S"],["s","e"],["e","w"],["S","E"],["E","W"],["n","p"],["n","P"],["p","P"],["p","k"],["k","a"],["a","f"],["P","K"],["K","A"],["A","F"]];
export default function ExerciseDemo({motion="stretch",animate=false}) {
  const [reduced,setReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(()=>{const m=window.matchMedia("(prefers-reduced-motion: reduce)");const fn=()=>setReduced(m.matches);m.addEventListener("change",fn);return ()=>m.removeEventListener("change",fn);},[]);
  const [a,b]=poses[motion]||poses.stretch;
  const moving=animate&&!reduced;
  const anim=(attr,start,end)=>moving?<animate attributeName={attr} values={`${start};${end};${start}`} dur="2.8s" repeatCount="indefinite" />:null;
  const torso=p=>["s","S","P","p"].map(k=>p[k].join(",")).join(" ");
  return <svg className="exercise-demo" viewBox="0 0 220 180" role="img" aria-label="Illustrative exercise movement">
    <path d="M15 163 H205" stroke="#9db4ce" strokeWidth="2" />
    {links.map(([j,k])=><line key={j+k} x1={a[j][0]} y1={a[j][1]} x2={a[k][0]} y2={a[k][1]} stroke="#23569b" strokeWidth={["k","K","p","P"].includes(j)?11:8} strokeLinecap="round">
      {anim("x1",a[j][0],b[j][0])}{anim("y1",a[j][1],b[j][1])}{anim("x2",a[k][0],b[k][0])}{anim("y2",a[k][1],b[k][1])}
    </line>)}
    <polygon points={torso(a)} fill="#397bd1" stroke="#23569b" strokeWidth="3" strokeLinejoin="round">
      {anim("points",torso(a),torso(b))}
    </polygon>
    <circle cx={a.h[0]} cy={a.h[1]} r="11" fill="#6ca4ef" stroke="#2368c8" strokeWidth="3">{anim("cx",a.h[0],b.h[0])}{anim("cy",a.h[1],b.h[1])}</circle>
    <line x1={a.h[0]} y1={a.h[1]+8} x2={a.n[0]} y2={a.n[1]} stroke="#2368c8" strokeWidth="6" strokeLinecap="round">
      {anim("x1",a.h[0],b.h[0])}{anim("y1",a.h[1]+8,b.h[1]+8)}{anim("x2",a.n[0],b.n[0])}{anim("y2",a.n[1],b.n[1])}
    </line>
  </svg>;
}
