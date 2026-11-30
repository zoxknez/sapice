"use client";
import {useRef,useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import {collectCoreBackup,parseCoreBackup,restoreCoreBackup,snapshotCoreBackup,MAX_CORE_BACKUP_BYTES,type CoreBackup,type CoreBackupSnapshot} from "@/lib/catalog/core-backup";
import {formatDecimal} from "@/lib/number-format";
export function LocalDataTools({locale}:{locale:AppLocale}){
 const sr=locale==="sr";
 const [notice,setNotice]=useState(""),[pending,setPending]=useState<{data:CoreBackup;snapshot:CoreBackupSnapshot}|null>(null),[reload,setReload]=useState(false);
 const selection=useRef(0);
 function backup(){
  try{
   const data=collectCoreBackup(localStorage);if(!data)throw Error("no valid records");
   const blob=new Blob([JSON.stringify(data)],{type:"application/json"});
   if(blob.size>MAX_CORE_BACKUP_BYTES){setNotice(sr?"Kopija prelazi dozvoljenih 8 MB. Koristite pojedinačne izvoze.":"Backup exceeds 8 MB. Use individual exports.");return;}
   const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="sapice-core-backup.json";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
   setNotice(sr?"Rezervna kopija generisana.":"Backup generated.");
  }catch{setNotice(sr?"Nema validnih zapisa ili skladište nije dostupno.":"No valid records or storage unavailable.");}
 }
 async function clearCaches(){
  if(!window.confirm(sr?"Obrisati keš posećenih stranica i dodatnih resursa? Obavezne offline stranice i lokalni podaci ostaju.":"Clear cached visited pages and additional assets? Required offline pages and local records remain."))return;
  try{if(!("caches" in window))throw Error("not supported");const required=new Set(["/sr/offline","/en/offline","/offline-vault.html","/offline-vault.js","/offline-inspection.html","/offline-inspection.js"]);const keys=(await caches.keys()).filter(k=>/^sapice-v\d+:(static|pages)$/.test(k));for(const key of keys){if(key.endsWith(":pages"))await caches.delete(key);else{const cache=await caches.open(key);for(const request of await cache.keys())if(!required.has(new URL(request.url).pathname))await cache.delete(request);}}setNotice(sr?"Dodatni keš obrisan; obavezne offline stranice su zadržane ako su već bile sačuvane.":"Additional cache cleared; required offline pages retained if previously cached.");}
  catch{setNotice(sr?"Brisanje keša nije uspelo.":"Could not clear caches.");}
 }
 return <section className="section-inline" id="local-data-tools"><h2>{sr?"Lokalni podaci i offline prostor":"Local data and offline storage"}</h2>
  <div className="budget-panel"><p>{sr?"Jedinstvena JSON kopija radionice, aktivnih cena, projekata, humanitarne akcije i registra skloništa. Ne obuhvata regionalne profile, nacrte, prototipske zapise, pojedinačne kontrolne liste, IndexedDB arhive ili keš. Nije šifrovana.":"Unified JSON copy of workshop, active prices, projects, rescue action and shelter registry. Excludes regional profiles, drafts, prototype records, individual checklists, IndexedDB archives or cache. Not encrypted."}</p>
   <button type="button" onClick={backup}>{sr?"Izvezi osnovne podatke":"Export core data"}</button>
   <label><span>{sr?"Uvezi kopiju":"Import backup"}</span><input type="file" accept=".json,application/json" disabled={reload} onChange={async e=>{const file=e.target.files?.[0],token=++selection.current;e.target.value="";setPending(null);if(!file)return;try{if(file.size>MAX_CORE_BACKUP_BYTES)throw Error("size");const data=parseCoreBackup(JSON.parse(await file.text()));if(token!==selection.current)return;if(!data)throw Error("invalid");setPending({data,snapshot:snapshotCoreBackup(localStorage,data)});}catch{if(token===selection.current)setNotice(sr?"Nevažeća kopija ili nedostupno skladište.":"Invalid backup or storage unavailable.");}}}/></label>
   {pending&&<div><p>{sr?"Zameni samo sledeće kategorije, a ostale zadrži":"Replace only the following categories, retaining others"}: {Object.keys(pending.data).filter(k=>k!=="version").join(", ")}</p><button type="button" onClick={()=>{let result:ReturnType<typeof restoreCoreBackup>;try{result=restoreCoreBackup(localStorage,pending.data,pending.snapshot);}catch{result="FAILED";}setPending(null);if(result==="OK"){setReload(true);window.location.reload();}else setNotice(result==="STALE"?(sr?"Podaci su promenjeni nakon izbora kopije. Izaberite datoteku ponovo.":"Data changed after selecting the backup. Select the file again."):result==="ROLLBACK_FAILED"?(sr?"Uvoz nije završen; vraćanje prethodnih vrednosti nije potpuno uspelo. Proverite lokalne podatke.":"Import incomplete; previous values could not all be restored. Inspect local records."):(sr?"Uvoz nije uspeo: "+result:"Import failed: "+result));}}>{sr?"Potvrdi zamenu":"Confirm replacement"}</button><button type="button" onClick={()=>setPending(null)}>{sr?"Otkaži":"Cancel"}</button></div>}
   {reload&&<button type="button" onClick={()=>window.location.reload()}>{sr?"Osveži stranicu":"Reload page"}</button>}
   <button type="button" onClick={async()=>{try{const info=await navigator.storage.estimate();setNotice((sr?"Procena ukupnog prostora ovog sajta: ":"Estimated total site usage: ")+formatDecimal(((info.usage??0)/1048576), 1, locale)+" MB / "+formatDecimal(((info.quota??0)/1048576), 1, locale)+" MB");}catch{setNotice(sr?"Procena nije dostupna.":"Estimate unavailable.");}}}>{sr?"Proveri zauzeće":"Check usage"}</button>
   <button type="button" onClick={()=>void clearCaches()}>{sr?"Obriši dodatni offline keš":"Clear additional offline cache"}</button>
   <p role="status">{notice}</p>
  </div></section>;
}
