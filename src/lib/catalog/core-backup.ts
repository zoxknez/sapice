import {z} from "@/lib/zod";
import {currencies} from "@/lib/currency";
import {parseWorkshop,workshopStorageKey,type Workshop} from "@/lib/catalog/inventory";
import {parsePriceProfile,priceProfileStorageKey,type PriceProfile} from "@/lib/catalog/budget";
import {parseProjects,projectStorageKey,type SavedProject} from "@/lib/catalog/local-projects";
import {parseRegistry,registryKey,type ShelterRegistry} from "@/lib/catalog/shelter-registry";
import {parseRescueAction,rescueActionKey,type RescueAction} from "@/lib/catalog/rescue-action";

const qty=z.number().finite().nonnegative().max(1e6);
const mm=z.number().finite().positive().max(10000);
const id=z.string().regex(/^[a-zA-Z0-9_:-]{1,160}$/);
const workshopSchema=z.object({version:z.literal(1),items:z.array(z.object({materialId:z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),quantity:qty,unit:z.enum(["SHEET","PIECE","LINEAR_M","AREA_M2","BALE","PACK"]),offcuts:z.array(z.object({widthMm:mm,heightMm:mm})).max(300),thicknessMm:mm.optional(),stockWidthMm:mm.optional(),stockHeightMm:mm.optional()})).max(500),tools:z.array(z.string().max(40)).max(40)});
const priceSchema=z.object({version:z.literal(1),currency:z.enum(currencies),prices:z.record(id.refine(k=>!["__proto__","constructor","prototype"].includes(k)),z.number().finite().nonnegative().max(1e9)).refine(p=>Object.keys(p).length<=1000)});
export type CoreBackup={version:1;workshop?:Workshop;prices?:PriceProfile;projects?:SavedProject[];rescue?:RescueAction;registry?:ShelterRegistry};
export function parseCoreBackup(value:unknown):CoreBackup|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const raw=value as Record<string,unknown>;
 if(raw.version!==1||Object.keys(raw).some(k=>!["version","workshop","prices","projects","rescue","registry"].includes(k)))return null;
 const result:CoreBackup={version:1};
 if("workshop" in raw){const checked=workshopSchema.safeParse(raw.workshop);if(!checked.success)return null;const parsed=parseWorkshop(checked.data);if(parsed.tools.length!==checked.data.tools.length||parsed.items.length!==checked.data.items.length)return null;result.workshop=parsed;}
 if("prices" in raw){const source=(raw.prices as {prices?:unknown}|null)?.prices;if(!source||typeof source!=="object"||Array.isArray(source)||Object.keys(source).some(k=>["__proto__","constructor","prototype"].includes(k)))return null;const checked=priceSchema.safeParse(raw.prices);if(!checked.success)return null;const parsed=parsePriceProfile(checked.data);if(Object.keys(parsed.prices).length!==Object.keys(source).length)return null;result.prices=parsed;}
 if("projects" in raw){const checked=parseProjects({version:1,projects:raw.projects});if(!checked)return null;result.projects=checked;}
 if("rescue" in raw){const checked=parseRescueAction(raw.rescue);if(!checked)return null;result.rescue=checked;}
 if("registry" in raw){const checked=parseRegistry(raw.registry);if(!checked)return null;result.registry=checked;}
 return Object.keys(result).length>1?result:null;
}
const coreBackupKeys=[["workshop",workshopStorageKey],["prices",priceProfileStorageKey],["projects",projectStorageKey],["rescue",rescueActionKey],["registry",registryKey]] as const;
export const MAX_CORE_BACKUP_BYTES=8_000_000;
export function collectCoreBackup(storage:Storage):CoreBackup|null{
 const raw:Record<string,unknown>={version:1};
 for(const [field,key] of coreBackupKeys){const value=storage.getItem(key);if(value!==null){const parsed:unknown=JSON.parse(value);if(field==="projects"){const projects=parseProjects(parsed);if(!projects)return null;raw[field]=projects;}else raw[field]=parsed;}}
 return parseCoreBackup(raw);
}
/** Record only included categories, so unrelated storage changes do not block restore. */
export type CoreBackupSnapshot=ReadonlyArray<readonly [string,string|null]>;
export function snapshotCoreBackup(storage:Pick<Storage,"getItem">,backup:CoreBackup):CoreBackupSnapshot{
 return coreBackupKeys.filter(([field])=>backup[field]!==undefined).map(([,key])=>[key,storage.getItem(key)] as const);
}
/** Validate before writing. Reject stale previews; rollback only successfully changed
 * values, and never knowingly overwrite a newer external write. localStorage is not atomic.
 */
export function restoreCoreBackup(storage:Pick<Storage,"getItem"|"setItem"|"removeItem">,input:unknown,expected?:CoreBackupSnapshot):"OK"|"INVALID"|"FAILED"|"STALE"|"ROLLBACK_FAILED"{
 const backup=parseCoreBackup(input);
 if(!backup)return "INVALID";
 const writes=coreBackupKeys.filter(([field])=>backup[field]!==undefined).map(([field,key])=>[key,JSON.stringify(field==="projects"?{version:1,projects:backup.projects}:backup[field])] as const);
 let previous:CoreBackupSnapshot;
 try{
  if(new TextEncoder().encode(JSON.stringify(backup)).length>MAX_CORE_BACKUP_BYTES)return "INVALID";
  previous=snapshotCoreBackup(storage,backup);
  if(expected&&(expected.length!==previous.length||previous.some(([key,value])=>!expected.some(([k,v])=>k===key&&v===value))))return "STALE";
 }catch{return "FAILED";}
 const changed:Array<{key:string;before:string|null;after:string}>=[];
 let reason:"FAILED"|"STALE"="FAILED";
 try{
  for(const [key,after] of writes){
   const before=previous.find(([k])=>k===key)![1];
   if(storage.getItem(key)!==before){reason="STALE";throw Error("Stale backup");}
   if(before===after)continue;
   storage.setItem(key,after);
   changed.push({key,before,after});
  }
  return "OK";
 }catch{
  let rollbackFailed=false;
  for(const {key,before,after} of changed.reverse()){
   try{
    if(storage.getItem(key)!==after){rollbackFailed=true;continue;}
    if(before===null)storage.removeItem(key);else storage.setItem(key,before);
   }catch{rollbackFailed=true;}
  }
  return rollbackFailed?"ROLLBACK_FAILED":reason;
 }
}
