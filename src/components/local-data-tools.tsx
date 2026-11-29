"use client";
import {useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import {collectCoreBackup,parseCoreBackup,restoreCoreBackup,type CoreBackup} from "@/lib/catalog/core-backup";
export function LocalDataTools({locale}:{locale:AppLocale}){
 const sr=locale==="sr";
 const [notice,setNotice]=useState(""),[pending,setPending]=useState<CoreBackup|null>(null),[reload,setReload]=useState(false);
 function backup(){
  try{
   const data=collectCoreBackup(localStorage);if(!data)throw Error("no valid records");
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="sapice-core-backup.json";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
   setNotice(sr?"Rezervna kopija generisana.":"Backup generated.");
  }catch{setNotice(sr?"Nema validnih zapisa ili skladište nije dostupno.":"No valid records or storage unavailable.");}
 }
 async function clearCaches(){
  if(!window.confirm(sr?"Obrisati samo offline keš aplikacije? Sačuvani projekti i podešavanja ostaju.":"Clear only app offline caches? Saved projects and settings remain."))return;
  try{if(!("caches" in window))throw Error("not supported");const keys=(await caches.keys()).filter(k=>/^sapice-v\d+:(static|pages)$/.test(k));await Promise.all(keys.map(k=>caches.delete(k)));setNotice(sr?"Offline keš obrisan; ponovni pristup može zahtevati internet.":"Offline cache cleared; future access may require internet.");}
  catch{setNotice(sr?"Brisanje keša nije uspelo.":"Could not clear caches.");}
 }
 return <section className="section-inline" id="local-data-tools"><h2>{sr?"Lokalni podaci i offline prostor":"Local data and offline storage"}</h2>
  <div className="budget-panel"><p>{sr?"Jedinstvena JSON kopija radionice, aktivnih cena, projekata i humanitarne akcije. Ne obuhvata regionalne profile, nacrte, prototipske zapise, pojedinačne kontrolne liste ili keš. Nije šifrovana.":"Unified JSON copy of workshop, active prices, projects and rescue action. Excludes regional profiles, drafts, prototype records, individual checklists and cache. Not encrypted."}</p>
   <button type="button" onClick={backup}>{sr?"Izvezi osnovne podatke":"Export core data"}</button>
   <label><span>{sr?"Uvezi kopiju":"Import backup"}</span><input type="file" accept=".json,application/json" disabled={reload} onChange={async e=>{const file=e.target.files?.[0];setPending(null);if(!file)return;try{if(file.size>8_000_000)throw Error("size");const data=parseCoreBackup(JSON.parse(await file.text()));if(!data)throw Error("invalid");setPending(data);}catch{setNotice(sr?"Nevažeća kopija.":"Invalid backup.");}}}/></label>
   {pending&&<div><p>{sr?"Zameni samo sledeće kategorije, a ostale zadrži":"Replace only the following categories, retaining others"}: {Object.keys(pending).filter(k=>k!=="version").join(", ")}</p><button type="button" onClick={()=>{const result=restoreCoreBackup(localStorage,pending);setPending(null);if(result==="OK"){setReload(true);setNotice(sr?"Uvoz uspeo. Osvežite stranicu pre daljeg rada da se učitaju uvezeni podaci.":"Import succeeded. Reload before further work to load imported data.");}else setNotice(sr?"Uvoz nije uspeo: "+result:"Import failed: "+result);}}>{sr?"Potvrdi zamenu":"Confirm replacement"}</button><button type="button" onClick={()=>setPending(null)}>{sr?"Otkaži":"Cancel"}</button></div>}
   {reload&&<button type="button" onClick={()=>window.location.reload()}>{sr?"Osveži stranicu":"Reload page"}</button>}
   <button type="button" onClick={async()=>{try{const info=await navigator.storage.estimate();setNotice((sr?"Procena ukupnog prostora ovog sajta: ":"Estimated total site usage: ")+((info.usage??0)/1048576).toFixed(1)+" MB / "+((info.quota??0)/1048576).toFixed(1)+" MB");}catch{setNotice(sr?"Procena nije dostupna.":"Estimate unavailable.");}}}>{sr?"Proveri zauzeće":"Check usage"}</button>
   <button type="button" onClick={()=>void clearCaches()}>{sr?"Obriši offline keš":"Clear offline cache"}</button>
   <p role="status">{notice}</p>
  </div></section>;
}
