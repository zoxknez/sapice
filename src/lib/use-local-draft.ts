"use client";
import {useEffect,useRef,useState} from "react";
import {writeLocalSnapshot} from "@/lib/local-snapshot";

export type DraftStatus="LOADING"|"READY"|"INVALID"|"STALE"|"FAILED";
/** Mount the caller with the plan identity as its key. No automatic write on load.
 * Invalid existing records are preserved; edits remain in memory when saving fails.
 */
export function useLocalDraft<T>(key:string,initial:()=>T,parse:(input:unknown)=>T|null){
 const [value,setValue]=useState(initial);
 const [status,setStatus]=useState<DraftStatus>("LOADING");
 const snapshot=useRef<string|null|undefined>(undefined);
 const current=useRef(value);
 const config=useRef({initial,parse});
 useEffect(()=>{
  const timer=window.setTimeout(()=>{
   try{
    const raw=window.localStorage.getItem(key);
    const loaded=raw===null?config.current.initial():config.current.parse(JSON.parse(raw));
    if(loaded===null)throw Error("invalid");
    snapshot.current=raw;current.current=loaded;setValue(loaded);setStatus("READY");
   }catch{snapshot.current=undefined;setStatus("INVALID");}
  },0);
  const changed=(event:StorageEvent)=>{if(event.key===key||event.key===null)setStatus(old=>old==="LOADING"?old:"STALE");};
  window.addEventListener("storage",changed);
  return()=>{window.clearTimeout(timer);window.removeEventListener("storage",changed);};
 },[key]);
 function update(next:T|((previous:T)=>T)){
  if(status==="LOADING")return;
  const result=typeof next==="function"?(next as (previous:T)=>T)(current.current):next;
  current.current=result;setValue(result);
  if(snapshot.current===undefined)return;
  try{
   const raw=JSON.stringify(result);
   const saved=writeLocalSnapshot(window.localStorage,key,snapshot.current,raw);
   if(saved==="OK"){snapshot.current=raw;setStatus("READY");}
   else setStatus(saved);
  }catch{setStatus("FAILED");}
 }
 return {value,status,update};
}
