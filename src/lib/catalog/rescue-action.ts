import {z} from "@/lib/zod";
const text=(max:number)=>z.string().trim().min(1).max(max);
const id=z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===v;});
const task=z.object({id,title:text(160),owner:z.string().max(80),done:z.boolean()});
const donation=z.object({id,description:text(160),quantity:z.number().finite().positive().max(1e6),unit:text(30)});
const build=z.object({id,slug:id,fingerprint:id,target:z.number().int().min(1).max(1000),built:z.number().int().min(0),installed:z.number().int().min(0)}).refine(v=>v.installed<=v.built&&v.built<=v.target);
const unique=<T extends {id:string}>(items:T[])=>new Set(items.map(x=>x.id)).size===items.length;
export const rescueActionSchema=z.object({version:z.literal(1),name:z.string().max(120),date:date.or(z.literal("")),tasks:z.array(task).max(200).refine(unique),donations:z.array(donation).max(200).refine(unique),builds:z.array(build).max(74).refine(unique)});
export type RescueAction=z.infer<typeof rescueActionSchema>;
export const emptyRescueAction:RescueAction={version:1,name:"",date:"",tasks:[],donations:[],builds:[]};
export const rescueActionKey="sapice:rescue-action:v1";
export function parseRescueAction(raw:unknown){const r=rescueActionSchema.safeParse(raw);return r.success?r.data:null;}
export function actionProgress(a:RescueAction){return {tasks:a.tasks.length,done:a.tasks.filter(t=>t.done).length,target:a.builds.reduce((n,b)=>n+b.target,0),built:a.builds.reduce((n,b)=>n+b.built,0),installed:a.builds.reduce((n,b)=>n+b.installed,0)};}
