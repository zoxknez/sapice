import {validDate} from "@/lib/catalog/local-projects";
export type ChecklistKey =
  | "structureStable"
  | "noSharpEdges"
  | "insulationEnclosed"
  | "roofSecured"
  | "interiorDry"
  | "ventilationObserved"
  | "noVisibleCondensation"
  | "entranceClear"
  | "beddingDry"
  | "heatingProductChecked";

export type EvidenceState = {
  prototypeId: string;
  buildDate: string;
  observationDate: string;
  outsideTempC: string;
  insideTempC: string;
  insideRhPct: string;
  observationHours: string;
  deviationNotes: string;
  observationNotes: string;
  checklist: Record<ChecklistKey, boolean>;
};

const emptyChecklist: Record<ChecklistKey, boolean> = {
  structureStable: false,
  noSharpEdges: false,
  insulationEnclosed: false,
  roofSecured: false,
  interiorDry: false,
  ventilationObserved: false,
  noVisibleCondensation: false,
  entranceClear: false,
  beddingDry: false,
  heatingProductChecked: false
};

export function initialState(): EvidenceState {
  return {
    prototypeId: "",
    buildDate: "",
    observationDate: "",
    outsideTempC: "",
    insideTempC: "",
    insideRhPct: "",
    observationHours: "",
    deviationNotes: "",
    observationNotes: "",
    checklist: {...emptyChecklist}
  };
}


export function parseEvidenceDraft(input:unknown):EvidenceState|null{
 if(!input||typeof input!=="object"||Array.isArray(input))return null;
 const raw=input as Record<string,unknown>,result=initialState();
 const fields=["prototypeId","buildDate","observationDate","outsideTempC","insideTempC","insideRhPct","observationHours","deviationNotes","observationNotes"] as const;
 for(const field of fields){
  if(!(field in raw))continue;
  const value=raw[field];
  if(typeof value!=="string"||value.length>(field.endsWith("Notes")?10000:field==="prototypeId"?200:64))return null;
  result[field]=value;
 }
 if("checklist" in raw){
  const checks=raw.checklist;
  if(!checks||typeof checks!=="object"||Array.isArray(checks))return null;
  for(const key of Object.keys(emptyChecklist) as ChecklistKey[]){
   if(!(key in checks))continue;
   const value=(checks as Record<string,unknown>)[key];
   if(typeof value!=="boolean")return null;
   result.checklist[key]=value;
  }
 }
 return result;
}
/** Do not infer measurements from missing data. Drafts may be incomplete. */
export function evidenceMeasurementsValid(state:EvidenceState){
 const numeric=(value:string,min:number,max:number)=>value===""||/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)&&Number.isFinite(Number(value))&&Number(value)>=min&&Number(value)<=max;
 return (!state.buildDate||validDate(state.buildDate))&&(!state.observationDate||validDate(state.observationDate))&&(!state.buildDate||!state.observationDate||state.observationDate>=state.buildDate)&&numeric(state.insideRhPct,0,100)&&numeric(state.observationHours,0,Number.MAX_SAFE_INTEGER)&&numeric(state.outsideTempC,-273.15,Number.MAX_SAFE_INTEGER)&&numeric(state.insideTempC,-273.15,Number.MAX_SAFE_INTEGER);
}
