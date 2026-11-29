/** Versioned local-only records. Imported records are untrusted user notes, never validation evidence. */
export type MaintenanceEntry={id:string;date:string;kind:"INSPECTION"|"CLEANING"|"REPAIR"|"BEDDING"|"OTHER";note:string;cost:string};
export type SavedProject={id:string;slug:string;fingerprint:string;name:string;createdOn:string;units:number;currency:"RSD"|"EUR"|"USD"|"GBP";nextCheck:string;logs:MaintenanceEntry[]};
export const projectStorageKey="sapice:local-projects:v1";
export const kinds=["INSPECTION","CLEANING","REPAIR","BEDDING","OTHER"] as const;
export const currencies=["RSD","EUR","USD","GBP"] as const;
const obj=(value:unknown):Record<string,unknown>|null=>value!==null&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:null;
const safeId=(v:unknown):v is string=>typeof v==="string"&&/^[a-zA-Z0-9_-]{1,100}$/.test(v);
const str=(v:unknown,max:number):v is string=>typeof v==="string"&&v.length<=max;
export function validDate(value:unknown):value is string{
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+"T00:00:00Z");
  return Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===value;
}
export function validCost(value:unknown):value is string{
  return typeof value==="string"&&(value===""||(/^\d{1,9}(\.\d{1,2})?$/.test(value)&&Number.isFinite(Number(value))));
}
export function parseProjects(raw:unknown):SavedProject[]|null{
  const root=obj(raw);
  if(!root||root.version!==1||!Array.isArray(root.projects)||root.projects.length>50)return null;
  const records:SavedProject[]=[];
  const ids=new Set<string>();
  for(const value of root.projects){
    const p=obj(value);
    if(!p||!safeId(p.id)||ids.has(p.id)||!safeId(p.slug)||!safeId(p.fingerprint)||!str(p.name,100)||!p.name.trim()||!validDate(p.createdOn)||
      typeof p.units!=="number"||!Number.isInteger(p.units)||p.units<1||p.units>100||
      !currencies.includes(p.currency as SavedProject["currency"])||(p.nextCheck!==""&&!validDate(p.nextCheck))||!Array.isArray(p.logs)||p.logs.length>200)return null;
    const logs:MaintenanceEntry[]=[];const logIds=new Set<string>();
    for(const item of p.logs){
      const l=obj(item);
      if(!l||!safeId(l.id)||logIds.has(l.id)||!validDate(l.date)||!kinds.includes(l.kind as MaintenanceEntry["kind"])||!str(l.note,1000)||!validCost(l.cost))return null;
      logIds.add(l.id);logs.push({id:l.id,date:l.date,kind:l.kind as MaintenanceEntry["kind"],note:l.note,cost:l.cost});
    }
    ids.add(p.id);records.push({id:p.id,slug:p.slug,fingerprint:p.fingerprint,name:p.name,createdOn:p.createdOn,units:p.units,currency:p.currency as SavedProject["currency"],nextCheck:p.nextCheck as string,logs});
  }
  return records;
}
export function maintenanceTotal(project:SavedProject){
  const knownCents=project.logs.reduce((sum,l)=>sum+(l.cost===""?0:Math.round(Number(l.cost)*100)),0);
  return {known:knownCents/100,unknown:project.logs.filter(l=>l.cost==="").length};
}
export function dateStatus(next:string,today:string):"NOT_SET"|"OVERDUE"|"TODAY"|"UPCOMING"{
  if(!validDate(next)||!validDate(today))return "NOT_SET";
  return next<today?"OVERDUE":next===today?"TODAY":"UPCOMING";
}
