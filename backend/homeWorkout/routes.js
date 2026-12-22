import { Router } from "express";
import { readFile } from "node:fs/promises";
import { authMiddleware } from "../middleware/authMiddleware.js";
import prisma from "../config/database.js";

const router=Router();
router.use(authMiddleware);
const catalog=JSON.parse((await readFile(new URL("../data/home-workout-catalog.json",import.meta.url),"utf8")).replace(/^\uFEFF/,""));
let seedPromise;
function seedCatalog() {
  if(!seedPromise) seedPromise=prisma.workoutCatalogItem.createMany({
    data:catalog.map(item=>({id:item.id,kind:item.kind,sortOrder:item.order,data:item})),skipDuplicates:true
  }).catch(error=>{seedPromise=null;throw error;});
  return seedPromise;
}
const validDay=v=>typeof v==="string" && /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
const numberIn=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const shortText=(v,max=191)=>typeof v==="string" && v.trim().length>0 && v.length<=max;
const fail=(res,message)=>res.status(400).json({message});
async function isAdmin(id) {
  return Boolean((await prisma.user.findUnique({where:{id},select:{workoutAdmin:true}}))?.workoutAdmin);
}
async function admin(req,res,next) {
  if(!await isAdmin(req.user.id)) return res.status(403).json({message:"Workout catalog management is limited to administrators."});
  next();
}
router.get("/catalog",async (req,res)=>{
  await seedCatalog();
  const rows=await prisma.workoutCatalogItem.findMany({where:{archived:false},orderBy:[{kind:"asc"},{sortOrder:"asc"},{id:"asc"}]});
  res.json({items:rows.map(r=>({...r.data,id:r.id,kind:r.kind,order:r.sortOrder}))});
});
router.get("/workspace",async (req,res)=>{
  const userId=req.user.id;
  const [workspace,sessions,weights,canManageCatalog]=await Promise.all([
    prisma.workoutWorkspace.findUnique({where:{userId}}),
    prisma.workoutSession.findMany({where:{userId},orderBy:{createdAt:"desc"}}),
    prisma.weightRecord.findMany({where:{userId},orderBy:{dayKey:"asc"}}),isAdmin(userId)
  ]);
  res.json({data:workspace?.data||{},sessions,weights,canManageCatalog});
});
router.put("/workspace",async (req,res)=>{
  const data=req.body?.data;
  if(!data || typeof data!=="object" || Array.isArray(data) || JSON.stringify(data).length>200000)
    return fail(res,"A workout workspace object is required.");
  const allowed=["settings","customWorkouts","challenges","draft","recent","profile"];
  const clean=Object.fromEntries(allowed.filter(k=>data[k]!==undefined).map(k=>[k,data[k]]));
  await prisma.workoutWorkspace.upsert({where:{userId:req.user.id},create:{userId:req.user.id,data:clean},update:{data:clean}});
  res.json({data:clean});
});
router.post("/sessions",async (req,res)=>{
  const b=req.body||{}, userId=req.user.id;
  if(!shortText(b.clientId,100)||!shortText(b.programId,100)||!shortText(b.name)||!validDay(b.dayKey)||
    !numberIn(b.seconds,1,86400)||!Number.isInteger(b.seconds)||!Number.isInteger(b.exercisesCompleted)||
    !numberIn(b.exercisesCompleted,1,1000)) return fail(res,"Invalid workout session.");
  const challengeId=b.challengeId||null, challengeDay=b.challengeDay??null;
  if((challengeId!==null||challengeDay!==null) && (!shortText(challengeId,100)||!Number.isInteger(challengeDay)||!numberIn(challengeDay,1,28)))
    return fail(res,"Invalid challenge day.");
  const kg=numberIn(b.weight,25,350)?b.weight:70;
  const calories=Math.round(4*3.5*kg/200*(b.seconds/60));
  const data={userId,clientId:b.clientId,programId:b.programId,name:b.name.trim(),dayKey:b.dayKey,
    seconds:b.seconds,exercisesCompleted:b.exercisesCompleted,calories,challengeId,challengeDay};
  try {
    const session=await prisma.workoutSession.create({data});
    res.status(201).json({session});
  } catch(error) {
    if(error.code!=="P2002") throw error;
    const session=await prisma.workoutSession.findFirst({where:{userId,OR:[{clientId:b.clientId},...(challengeId?[{challengeId,challengeDay}]:[])]}});
    if(!session) throw error;
    res.json({session});
  }
});
router.put("/weights/:day",async (req,res)=>{
  const dayKey=req.params.day, kg=req.body?.kg;
  if(!validDay(dayKey)||!numberIn(kg,25,350)) return fail(res,"Enter a weight from 25 to 350 kg and a valid date.");
  const record=await prisma.weightRecord.upsert({where:{userId_dayKey:{userId:req.user.id,dayKey}},
    create:{userId:req.user.id,dayKey,kg},update:{kg}});
  res.json({record});
});
router.delete("/weights/:day",async (req,res)=>{
  await prisma.weightRecord.deleteMany({where:{userId:req.user.id,dayKey:req.params.day}});
  res.status(204).end();
});
function validItem(item) {
  if(!item || !["exercise","program","challenge"].includes(item.kind)||!shortText(item.name)||!Number.isInteger(item.order)||item.order<0) return false;
  if(item.kind==="exercise") return Array.isArray(item.areas)&&item.areas.length>0&&item.areas.every(a=>shortText(a,40))&&
    shortText(item.tip,500)&&shortText(item.motion,40)&&numberIn(item.reps,0,100)&&numberIn(item.seconds,5,600);
  if(item.kind==="program") return ["Beginner","Intermediate","Advanced"].includes(item.level)&&shortText(item.category,40)&&
    shortText(item.description,500)&&Array.isArray(item.entries)&&item.entries.length>0&&item.entries.length<=100&&
    item.entries.every(e=>shortText(e.exerciseId,100)&&Number.isInteger(e.sets)&&numberIn(e.sets,1,10)&&
      Number.isInteger(e.reps)&&numberIn(e.reps,0,100)&&numberIn(e.seconds,5,600)&&numberIn(e.rest,0,600));
  return shortText(item.description,500)&&item.days===28&&Array.isArray(item.programIds)&&item.programIds.length===28&&item.programIds.every(id=>shortText(id,100));
}
router.put("/catalog/:id",admin,async (req,res)=>{
  await seedCatalog();
  const item={...req.body?.item,id:req.params.id};
  if(!/^[a-zA-Z0-9_-]{1,100}$/.test(item.id)||!validItem(item)) return fail(res,"Invalid catalog item.");
  const existing=await prisma.workoutCatalogItem.findUnique({where:{id:item.id}});
  if(existing && existing.kind!==item.kind) return fail(res,"Catalog item type cannot change.");
  const refs=item.kind==="program"?item.entries.map(e=>e.exerciseId):item.kind==="challenge"?item.programIds:[];
  if(refs.length) {
    const count=await prisma.workoutCatalogItem.count({where:{id:{in:[...new Set(refs)]},kind:item.kind==="program"?"exercise":"program",archived:false}});
    if(count!==new Set(refs).size) return fail(res,"A referenced item is unavailable.");
  }
  await prisma.workoutCatalogItem.upsert({where:{id:item.id},create:{id:item.id,kind:item.kind,sortOrder:item.order,data:item},
    update:{sortOrder:item.order,data:item,archived:false}});
  res.json({item});
});
router.delete("/catalog/:id",admin,async (req,res)=>{
  await seedCatalog();
  const rows=await prisma.workoutCatalogItem.findMany({where:{archived:false}});
  if(rows.some(r=>r.id!==req.params.id && (r.data.entries?.some(e=>e.exerciseId===req.params.id)||r.data.programIds?.includes(req.params.id))))
    return fail(res,"Remove references to this item before archiving it.");
  await prisma.workoutCatalogItem.update({where:{id:req.params.id},data:{archived:true}});
  res.status(204).end();
});
export default router;
