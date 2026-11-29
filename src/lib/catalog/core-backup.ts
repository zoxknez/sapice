import {z} from "zod";
import {parseWorkshop,workshopStorageKey,type Workshop} from "@/lib/catalog/inventory";
import {parsePriceProfile,priceProfileStorageKey,type PriceProfile} from "@/lib/catalog/budget";
import {parseProjects,projectStorageKey,type SavedProject} from "@/lib/catalog/local-projects";
import {parseRegistry,registryKey,type ShelterRegistry} from "@/lib/catalog/shelter-registry";
import {parseRescueAction,rescueActionKey,type RescueAction} from "@/lib/catalog/rescue-action";

const qty=z.number().finite().nonnegative().max(1e6);
const mm=z.number().finite().positive().max(10000);
const id=z.string().regex(/^[a-zA-Z0-9_:-]{1,160}$/);
const workshopSchema=z.object({version:z.literal(1),items:z.array(z.object({materialId:id,quantity:qty,unit:z.enum(["SHEET","PIECE","LINEAR_M","AREA_M2","BALE","PACK"]),offcuts:z.array(z.object({widthMm:mm,heightMm:mm})).max(300),thicknessMm:mm.optional(),stockWidthMm:mm.optional(),stockHeightMm:mm.optional()})).max(500),tools:z.array(z.string().max(40)).max(40)});
const priceSchema=z.object({version:z.literal(1),currency:z.enum(["RSD","EUR","USD","GBP"]),prices:z.record(id,z.number().finite().nonnegative().max(1e9)).refine(p=>Object.keys(p).length<=1000)});
export type CoreBackup={version:1;workshop?:Workshop;prices?:PriceProfile;projects?:SavedProject[];rescue?:RescueAction;registry?:ShelterRegistry};
export function parseCoreBackup(value:unknown):CoreBackup|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const raw=value as Record<string,unknown>;
 if(raw.version!==1||Object.keys(raw).some(k=>!["version","workshop","prices","projects","rescue","registry"].includes(k)))return null;
 const result:CoreBackup={version:1};
 if("workshop" in raw){const checked=workshopSchema.safeParse(raw.workshop);if(!checked.success)return null;const parsed=parseWorkshop(checked.data);if(parsed.tools.length!==checked.data.tools.length)return null;result.workshop=parsed;}
 if("prices" in raw){const checked=priceSchema.safeParse(raw.prices);if(!checked.success)return null;result.prices=parsePriceProfile(checked.data);}
 if("projects" in raw){const checked=parseProjects({version:1,projects:raw.projects});if(!checked)return null;result.projects=checked;}
 if("rescue" in raw){const checked=parseRescueAction(raw.rescue);if(!checked)return null;result.rescue=checked;}
 if("registry" in raw){const checked=parseRegistry(raw.registry);if(!checked)return null;result.registry=checked;}
 return Object.keys(result).length>1?result:null;
}
export const coreBackupKeys=[["workshop",workshopStorageKey],["prices",priceProfileStorageKey],["projects",projectStorageKey],["rescue",rescueActionKey],["registry",registryKey]] as const;
export function collectCoreBackup(storage:Storage):CoreBackup|null{
 const raw:Record<string,unknown>={version:1};
 for(const [field,key] of coreBackupKeys){const value=storage.getItem(key);if(value!==null){const parsed:unknown=JSON.parse(value);raw[field]=field==="projects"?(parsed as {projects?:unknown})?.projects:parsed;}}
 return parseCoreBackup(raw);
}
/** Validate before writing. If a write fails, attempt rollback; storage may remain unavailable. */
export function restoreCoreBackup(storage:Storage,input:unknown):"OK"|"INVALID"|"FAILED"|"ROLLBACK_FAILED"{
 const backup=parseCoreBackup(input);
 if(!backup)return "INVALID";
 const writes=coreBackupKeys.filter(([field])=>backup[field]!==undefined);
 let previous:Array<[string,string|null]>=[];
 try{previous=writes.map(([,key])=>[key,storage.getItem(key)]);}catch{return "FAILED";}
 try{for(const [field,key] of writes){const value=field==="projects"?{version:1,projects:backup.projects}:backup[field];storage.setItem(key,JSON.stringify(value));}return "OK";}
 catch{try{for(const [key,value] of previous){if(value===null)storage.removeItem(key);else storage.setItem(key,value);}return "FAILED";}catch{return "ROLLBACK_FAILED";}}
}
