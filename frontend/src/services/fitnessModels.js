const regions=(chest,core,arms,shoulders,legs,hips)=>({
  Chest:[chest],Core:[core],Arms:arms,Triceps:arms,Shoulders:shoulders,
  ...(legs?{Legs:legs}:{}),...(hips?{Hips:[hips]}:{})
});
const frontA=regions([45,33,30,11],[44,42,22,12],[[26,24,15,13],[64,24,15,13]],[[30,24,13,9],[60,24,13,9]],[[36,65,16,27],[50,65,16,27]],[43,53,28,10]);
const frontB=regions([51,32,29,11],[51,42,21,12],[[36,36,12,15],[66,37,12,16]],[[39,27,13,8],[63,27,13,8]],[[43,64,17,29],[57,64,17,29]],[50,49,27,9]);
const frontC=regions([49,41,34,13],[49,59,27,18],[[27,53,13,24],[72,53,13,24]],[[32,34,15,10],[67,34,15,10]]);
const frontD=regions([48,47,40,16],[45,69,30,20],[[76,56,24,30],[23,61,12,25]],[[70,36,23,14],[29,38,14,12]]);
const frontE=regions([55,49,29,24],[55,78,20,27],[[31,32,21,30],[77,32,21,30]],[[39,39,15,20],[70,39,15,20]]);
const backA={Back:[[50,33,38,22]],Shoulders:[[35,27,17,11],[66,27,17,11]],Arms:[[27,34,15,19],[74,34,15,19]],Triceps:[[27,34,15,19],[74,34,15,19]],Glutes:[[50,51,26,12]],Hips:[[50,47,29,10]],Hamstrings:[[41,64,15,20],[59,64,15,20]],Legs:[[41,70,16,32],[59,70,16,32]]};
const backB={Back:[[55,43,45,36]],Shoulders:[[34,32,19,15],[73,29,19,15]],Arms:[[21,53,16,26],[87,51,15,25]],Triceps:[[21,53,16,26],[87,51,15,25]],Glutes:[[56,77,42,16]],Hips:[[55,68,38,10]]};
const backC={Back:[[81,66,35,43]],Shoulders:[[79,46,37,19]],Arms:[[39,39,50,24]],Triceps:[[39,39,50,24]]};

export const fitnessModels=[
 {id:"studio",name:"Studio athlete",src:"/fitness/athlete-photo.jpg",ratio:2/3,view:"Front",credit:"Instituto Alpha Fitness",url:"https://www.pexels.com/photo/man-standing-in-underwear-and-showing-off-muscles-26222781/",areas:frontA},
 {id:"standing",name:"Standing athlete",src:"/fitness/model-2951545.jpg",ratio:2/3,view:"Front",credit:"Dani Alejandro",url:"https://www.pexels.com/photo/muscular-shirtless-man-on-gray-background-2951545/",areas:frontB},
 {id:"portrait",name:"Studio portrait",src:"/fitness/model-9486824.jpg",ratio:1000/1498,view:"Front",credit:"ROCKETMANN TEAM",url:"https://www.pexels.com/photo/shirtless-man-in-black-shorts-posing-9486824/",areas:frontC},
 {id:"strength",name:"Strength portrait",src:"/fitness/model-17956267.jpg",ratio:2/3,view:"Front",credit:"Mohammad Ubaid",url:"https://www.pexels.com/photo/bodybuilder-showing-off-his-muscles-17956267/",areas:frontD},
 {id:"flex",name:"Flex pose",src:"/fitness/model-4131418.jpg",ratio:1000/585,view:"Front",credit:"Ferdinando Ferrazzi",url:"https://www.pexels.com/photo/shirtless-ethnic-bodybuilder-demonstrating-tense-muscles-on-black-background-4131418/",areas:frontE},
 {id:"back",name:"Back pose",src:"/fitness/back-photo.jpg",ratio:1200/1386,view:"Back",credit:"Wagner Robson",url:"https://www.pexels.com/photo/a-bodybuilder-showing-his-back-9105283/",areas:backA},
 {id:"back-side",name:"Back portrait",src:"/fitness/model-10764095.jpg",ratio:2/3,view:"Back",credit:"Josiah Matthew",url:"https://www.pexels.com/photo/topless-man-flexing-his-muscles-10764095/",areas:backB},
 {id:"back-arm",name:"Back and arm detail",src:"/fitness/model-8874917.jpg",ratio:2/3,view:"Back",credit:"Mike Jones",url:"https://www.pexels.com/photo/studio-shoot-of-a-mans-muscular-back-and-arm-against-black-background-8874917/",areas:backC}
];
export function modelRegions(model,part) {
  if(part==="All") return [];
  if(part==="Mobility" || part==="Cardio") return ({studio:[[45,52,55,95]],standing:[[50,51,45,93]],back:[[50,51,55,94]]})[model.id] || [];
  if(part==="Pelvic floor") return model.areas.Hips || [];
  return model.areas[part] || [];
}
export function modelsForPart(part) {
  if(part==="All") return fitnessModels;
  const compatible=fitnessModels.filter(m=>modelRegions(m,part).length);
  return compatible.length ? compatible : fitnessModels;
}
export function resolveModel(part,id) {
  const available=modelsForPart(part);
  return available.find(m=>m.id===id)||available[0];
}
