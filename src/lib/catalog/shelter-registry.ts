import {z} from "@/lib/zod";
import {shelterIdPattern} from "@/lib/catalog/shelter-qr";
import {validDate} from "@/lib/catalog/local-projects";
const key=z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const date=z.string().refine(validDate);
const log=z.object({id:z.string().regex(shelterIdPattern),date,kind:z.enum(["INSPECTION","CLEANING","REPAIR","BEDDING","OTHER"]),note:z.string().max(500)});
const record=z.object({id:z.string().regex(shelterIdPattern),slug:key,fingerprint:key,name:z.string().trim().min(1).max(100),site:z.string().max(120),createdOn:date,nextCheck:date.or(z.literal("")),state:z.enum(["BUILT","INSTALLED","RETIRED"]),logs:z.array(log).max(100).refine(a=>new Set(a.map(v=>v.id)).size===a.length)});
const schema=z.object({version:z.literal(1),shelters:z.array(record).max(250).refine(a=>new Set(a.map(v=>v.id)).size===a.length)});
export type ShelterRecord=z.infer<typeof record>;
export type ShelterRegistry=z.infer<typeof schema>;
export const registryKey="sapice:shelter-registry:v1";
export const emptyRegistry:ShelterRegistry={version:1,shelters:[]};
export function parseRegistry(input:unknown):ShelterRegistry|null{
 const checked=schema.safeParse(input);if(!checked.success)return null;
 if(new TextEncoder().encode(JSON.stringify(checked.data)).length>2_000_000)return null;
 return checked.data;
}
export function findShelter(registry:ShelterRegistry,query:string){
 const id=query.trim().replace(/^SAPICE:/i,"").toLowerCase();
 return shelterIdPattern.test(id)?registry.shelters.find(s=>s.id===id)??null:null;
}
