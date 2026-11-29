"use client";
import {useEffect,useRef,useState} from "react";
import {writeLocalSnapshot,isCurrentSnapshot} from "@/lib/local-snapshot";
import type {AppLocale} from "@/i18n/routing";
import type {CatalogEntry} from "@/lib/catalog/entries";
import {emptyRescueAction,parseRescueAction,actionProgress,rescueActionKey,type RescueAction} from "@/lib/catalog/rescue-action";
export function RescueActionBoard({entries,locale}:{entries:CatalogEntry[];locale:AppLocale}){
 const sr=locale==="sr";
 const [action,setAction]=useState<RescueAction>(emptyRescueAction),[ready,setReady]=useState(false),[notice,setNotice]=useState("");
 const snapshot=useRef<string|null|undefined>(undefined);
 const [task,setTask]=useState(""),[owner,setOwner]=useState(""),[description,setDescription]=useState(""),[quantity,setQuantity]=useState(""),[unit,setUnit]=useState("");
 const [slug,setSlug]=useState(entries[0]?.slug??""),[target,setTarget]=useState(10),[pending,setPending]=useState<RescueAction|null>(null);
 useEffect(()=>{const timer=window.setTimeout(()=>{try{const raw=localStorage.getItem(rescueActionKey);if(raw!==null){const data=parseRescueAction(JSON.parse(raw));if(!data)throw Error("invalid");setAction(data);}snapshot.current=raw;setReady(true);}catch{setNotice(sr?"Lokalni zapisi nisu čitljivi; neće biti prepisani.":"Local records unreadable; they will not be overwritten.");}},0);return()=>window.clearTimeout(timer);},[sr]);
 function save(next:RescueAction){
   if(!ready)return false;const checked=parseRescueAction(next);
   if(!checked){setNotice(sr?"Neispravan zapis.":"Invalid record.");return false;}
   const serialized=JSON.stringify(checked);
   const result=writeLocalSnapshot(localStorage,rescueActionKey,snapshot.current,serialized);
   if(result!=="OK"){setNotice(result==="STALE"?(sr?"Evidencija je promenjena na drugoj stranici. Osvežite pre čuvanja.":"Record changed elsewhere. Reload before saving."):(sr?"Čuvanje nije uspelo.":"Saving failed."));return false;}
   snapshot.current=serialized;setAction(checked);setNotice(sr?"Sačuvano lokalno.":"Saved locally.");return true;
 }
 function backup(){if(!isCurrentSnapshot(localStorage,rescueActionKey,snapshot.current)){setNotice(sr?"Osvežite stranicu pre izvoza.":"Reload before exporting.");return;}const url=URL.createObjectURL(new Blob([JSON.stringify(action,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="sapice-rescue-action.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),0);}
 const progress=actionProgress(action),selected=entries.find(e=>e.slug===slug);
 return <section className="section-inline" id="rescue-action">
  <h2>{sr?"Organizacija humanitarne akcije":"Rescue action management"}</h2>
  <p>{sr?"Lokalna evidencija jedne akcije, bez naloga, sinhronizacije ili servera. Koristite nadimke/uloge umesto ličnih podataka. Izvezite kopiju za drugu grupu ili uređaj; uvoz zamenjuje postojeću evidenciju.":"Local record for one action, without accounts, sync or server. Use nicknames/roles instead of personal information. Export a copy for another group or device; import replaces the current record."}</p>
  <fieldset disabled={!ready} className="budget-panel"><legend>{sr?"Akcija":"Action"}</legend>
   <label><span>{sr?"Naziv akcije":"Action name"}</span><input maxLength={120} value={action.name} onChange={e=>save({...action,name:e.target.value})}/></label>
   <label><span>{sr?"Planirani datum":"Planned date"}</span><input type="date" value={action.date} onChange={e=>save({...action,date:e.target.value})}/></label>
   <p>{sr?"Zadaci":"Tasks"} {progress.done}/{progress.tasks} · {sr?"Izrađeno":"Built"} {progress.built}/{progress.target} · {sr?"Postavljeno":"Installed"} {progress.installed}/{progress.target}</p>
   <h3>{sr?"Plan izrade":"Build targets"}</h3>
   <label><span>{sr?"Model":"Model"}</span><select value={slug} onChange={e=>setSlug(e.target.value)}>{entries.map(e=><option key={e.slug} value={e.slug}>{sr?e.nameSr:e.nameEn}</option>)}</select></label>
   <label><span>{sr?"Cilj":"Target"}</span><input type="number" min={1} max={1000} value={target} onChange={e=>setTarget(Number(e.target.value))}/></label>
   <button type="button" disabled={!selected||!Number.isInteger(target)||target<1||target>1000||action.builds.length>=74} onClick={()=>{if(selected)save({...action,builds:[...action.builds,{id:crypto.randomUUID(),slug:selected.slug,fingerprint:selected.planFingerprint,target,built:0,installed:0}]});}}>{sr?"Dodaj model":"Add model"}</button>
   {action.builds.map(b=>{const entry=entries.find(e=>e.slug===b.slug);return <div key={b.id}><strong>{entry?(sr?entry.nameSr:entry.nameEn):b.slug} · {b.target}</strong><p><code>{b.fingerprint}</code>{entry?.planFingerprint!==b.fingerprint&&(sr?" · ranija verzija":" · older version")}</p>
     <label><span>{sr?"Izrađeno":"Built"}</span><input type="number" min={b.installed} max={b.target} value={b.built} onChange={e=>save({...action,builds:action.builds.map(x=>x.id===b.id?{...x,built:Number(e.target.value)}:x)})}/></label>
     <label><span>{sr?"Postavljeno":"Installed"}</span><input type="number" min={0} max={b.built} value={b.installed} onChange={e=>save({...action,builds:action.builds.map(x=>x.id===b.id?{...x,installed:Number(e.target.value)}:x)})}/></label>
     <button type="button" onClick={()=>{if(window.confirm(sr?"Ukloniti stavku?":"Remove item?"))save({...action,builds:action.builds.filter(x=>x.id!==b.id)});}}>{sr?"Ukloni":"Remove"}</button></div>;})}
   <h3>{sr?"Zadaci i zaduženja":"Tasks and assignments"}</h3>
   <label><span>{sr?"Zadatak":"Task"}</span><input maxLength={160} value={task} onChange={e=>setTask(e.target.value)}/></label>
   <label><span>{sr?"Tim ili uloga":"Team or role"}</span><input maxLength={80} value={owner} onChange={e=>setOwner(e.target.value)}/></label>
   <button type="button" disabled={!task.trim()||action.tasks.length>=200} onClick={()=>{if(save({...action,tasks:[...action.tasks,{id:crypto.randomUUID(),title:task,owner,done:false}]})){setTask("");setOwner("");}}}>{sr?"Dodaj zadatak":"Add task"}</button>
   <ul>{action.tasks.map(t=><li key={t.id}><label><input type="checkbox" checked={t.done} onChange={e=>save({...action,tasks:action.tasks.map(x=>x.id===t.id?{...x,done:e.target.checked}:x)})}/>{t.title} {t.owner?" · "+t.owner:""}</label><button type="button" onClick={()=>save({...action,tasks:action.tasks.filter(x=>x.id!==t.id)})}>{sr?"Ukloni":"Remove"}</button></li>)}</ul>
   <h3>{sr?"Donirani materijal i alat":"Donated material and tools"}</h3>
   <label><span>{sr?"Opis (vrsta, dimenzije, debljina)":"Description (type, dimensions, thickness)"}</span><input maxLength={160} value={description} onChange={e=>setDescription(e.target.value)}/></label>
   <label><span>{sr?"Količina":"Quantity"}</span><input type="number" min={0} max={1000000} step="any" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
   <label><span>{sr?"Jedinica":"Unit"}</span><input maxLength={30} value={unit} onChange={e=>setUnit(e.target.value)}/></label>
   <button type="button" disabled={!description.trim()||!unit.trim()||!(Number(quantity)>0&&Number(quantity)<=1e6)||action.donations.length>=200} onClick={()=>{if(save({...action,donations:[...action.donations,{id:crypto.randomUUID(),description,quantity:Number(quantity),unit}]})){setDescription("");setQuantity("");setUnit("");}}}>{sr?"Dodaj donaciju":"Add donation"}</button>
   <ul>{action.donations.map(d=><li key={d.id}>{d.description} · {d.quantity} {d.unit} <button type="button" onClick={()=>save({...action,donations:action.donations.filter(x=>x.id!==d.id)})}>{sr?"Ukloni":"Remove"}</button></li>)}</ul>
   <p>{sr?"Donacije nisu automatski priznate kao kompatibilna zaliha; proverite stanje i mere.":"Donations are not automatically credited as compatible stock; verify condition and measurements."}</p>
   <button type="button" onClick={backup}>{sr?"Izvezi evidenciju (JSON)":"Export record (JSON)"}</button>
   <label><span>{sr?"Uvoz evidencije":"Import record"}</span><input type="file" accept=".json,application/json" onChange={async e=>{const file=e.target.files?.[0];setPending(null);if(!file)return;try{if(file.size>2000000)throw Error("size");const data=parseRescueAction(JSON.parse(await file.text()));if(!data)throw Error("invalid");setPending(data);}catch{setNotice(sr?"Nevažeća datoteka.":"Invalid file.");}}}/></label>
   {pending&&<p>{sr?"Zameniti trenutnu evidenciju uvezenom?":"Replace current record with imported one?"} <button type="button" onClick={()=>{if(save(pending))setPending(null);}}>{sr?"Potvrdi":"Confirm"}</button><button type="button" onClick={()=>setPending(null)}>{sr?"Otkaži":"Cancel"}</button></p>}
  </fieldset><p role="status">{notice}</p>
 </section>;
}
