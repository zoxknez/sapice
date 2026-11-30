"use client";
import {useEffect,useRef,useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import type {CatalogEntry} from "@/lib/catalog/entries";
import {writeLocalSnapshot,isCurrentSnapshot} from "@/lib/local-snapshot";
import {Link} from "@/i18n/navigation";
import {formatMoney} from "@/lib/currency";
import {currencies,kinds,parseProjects,projectStorageKey,maintenanceTotal,dateStatus,validDate,validCost,type SavedProject,type MaintenanceEntry} from "@/lib/catalog/local-projects";

const labels={INSPECTION:["Pregled","Inspection"],CLEANING:["Čišćenje","Cleaning"],REPAIR:["Popravka","Repair"],BEDDING:["Zamena posteljine","Bedding replacement"],OTHER:["Ostalo","Other"]};
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
function ProjectCard({project,entry,locale,update,remove}:{project:SavedProject;entry?:CatalogEntry;locale:AppLocale;update:(p:SavedProject)=>boolean;remove:()=>void}){
  const sr=locale==="sr";
  const [date,setDate]=useState(""),[kind,setKind]=useState<MaintenanceEntry["kind"]>("INSPECTION"),[note,setNote]=useState(""),[cost,setCost]=useState(""),[confirm,setConfirm]=useState(false);
  const outdated=!entry||entry.planFingerprint!==project.fingerprint;
  const total=maintenanceTotal(project);
  const status=dateStatus(project.nextCheck,today());
  const statusLabel={NOT_SET:["Nije zakazan","Not set"],OVERDUE:["Rok prošao","Overdue"],TODAY:["Danas","Today"],UPCOMING:["Predstoji","Upcoming"]}[status][sr?0:1];
  return <article className="budget-panel">
    <h3>{project.name}</h3>
    <p>{entry?<Link href={{pathname:"/models/[slug]",params:{slug:entry.slug}}}>{sr?entry.nameSr:entry.nameEn}</Link>:project.slug} · {project.units}×</p>
    <p><code>{project.fingerprint}</code> · {project.createdOn}</p>
    {outdated&&<p role="status">{sr?"Model je promenjen ili uklonjen. Beleške ostaju uz originalni otisak plana; ne prenose se na novu verziju.":"Model changed or was removed. Notes remain attached to the original fingerprint, not transferred to the new version."}</p>}
    <label><span>{sr?"Sledeći pregled (lični podsetnik)":"Next inspection (personal reminder)"}</span><input type="date" value={project.nextCheck} onChange={e=>{if(!e.target.value||validDate(e.target.value))update({...project,nextCheck:e.target.value});}}/></label>
    <p>{statusLabel} · {sr?"Rok se proverava kada otvorite stranicu, bez obaveštenja u pozadini.":"Date is checked when you open the page, without background notifications."}</p>
    <p>{sr?"Evidentirani troškovi održavanja":"Recorded maintenance costs"}: {formatMoney(total.known,project.currency,locale)} · {total.unknown} {sr?"bez unete cene":"without cost"}</p>
    <details><summary>{sr?"Evidencija održavanja":"Maintenance log"} ({project.logs.length})</summary>
      {project.logs.length>0&&<ul>{[...project.logs].sort((a,b)=>b.date.localeCompare(a.date)).map(log=><li key={log.id}><strong>{log.date} · {labels[log.kind][sr?0:1]}</strong><p>{log.note}</p><small>{log.cost===""?(sr?"Cena nepoznata":"Cost unknown"):log.cost+" "+project.currency}</small></li>)}</ul>}
      <label><span>{sr?"Datum":"Date"}</span><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
      <label><span>{sr?"Vrsta aktivnosti":"Activity"}</span><select value={kind} onChange={e=>setKind(e.target.value as MaintenanceEntry["kind"])}>{kinds.map(k=><option key={k} value={k}>{labels[k][sr?0:1]}</option>)}</select></label>
      <label><span>{sr?"Zapažanja":"Observations"}</span><textarea maxLength={1000} value={note} onChange={e=>setNote(e.target.value)}/></label>
      <label><span>{sr?"Trošak (prazno = nepoznato)":"Cost (blank = unknown)"} · {project.currency}</span><input type="number" min={0} step="0.01" value={cost} onChange={e=>setCost(e.target.value)}/></label>
      <button type="button" disabled={!validDate(date)||date>today()||!validCost(cost)||project.logs.length>=200} onClick={()=>{if(update({...project,logs:[...project.logs,{id:crypto.randomUUID(),date,kind,note:note.trim(),cost}]})){setNote("");setCost("");setDate("");}}}>{sr?"Dodaj zapis":"Add record"}</button>
    </details>
    {!confirm?<button type="button" onClick={()=>setConfirm(true)}>{sr?"Obriši projekat":"Remove project"}</button>:<p>{sr?"Obrisati i sve zapise?":"Delete all records too?"} <button type="button" onClick={remove}>{sr?"Da, obriši":"Yes, delete"}</button> <button type="button" onClick={()=>setConfirm(false)}>{sr?"Otkaži":"Cancel"}</button></p>}
  </article>;
}
export function LocalProjects({entries,locale}:{entries:CatalogEntry[];locale:AppLocale}){
  const sr=locale==="sr";
  const [projects,setProjects]=useState<SavedProject[]>([]),[ready,setReady]=useState(false),[notice,setNotice]=useState("");
  const [name,setName]=useState(""),[slug,setSlug]=useState(entries[0]?.slug??""),[units,setUnits]=useState(1),[currency,setCurrency]=useState<SavedProject["currency"]>("RSD");
  const [pending,setPending]=useState<SavedProject[]|null>(null);
  const snapshot=useRef<string|null|undefined>(undefined);
  useEffect(()=>{const timer=window.setTimeout(()=>{
    try{const raw=localStorage.getItem(projectStorageKey);if(raw!==null){const parsed=parseProjects(JSON.parse(raw));if(!parsed)throw Error("invalid");setProjects(parsed);}snapshot.current=raw;setReady(true);}
    catch{setNotice(sr?"Lokalni podaci nisu čitljivi; nećemo ih prepisati.":"Local records cannot be read; they will not be overwritten.");}
  },0);return()=>window.clearTimeout(timer);},[sr]);
  function save(next:SavedProject[]){
    if(!ready)return false;
    const checked=parseProjects({version:1,projects:next});
    if(!checked){setNotice(sr?"Neispravni podaci.":"Invalid records.");return false;}
    const serialized=JSON.stringify({version:1,projects:checked});
    if(new TextEncoder().encode(serialized).length>5_000_000){setNotice(sr?"Prekoračeno ograničenje veličine kopije.":"Backup size limit exceeded.");return false;}
    const result=writeLocalSnapshot(localStorage,projectStorageKey,snapshot.current,serialized);
    if(result!=="OK"){setNotice(result==="STALE"?(sr?"Projekti su promenjeni na drugoj stranici. Osvežite pre čuvanja.":"Projects changed elsewhere. Reload before saving."):(sr?"Čuvanje nije uspelo.":"Saving failed."));return false;}
    snapshot.current=serialized;setProjects(checked);setNotice(sr?"Sačuvano lokalno.":"Saved locally.");return true;
  }
  const selected=entries.find(e=>e.slug===slug);
  function downloadJson(filename:string,value:unknown){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),0);}
  function backup(){if(!isCurrentSnapshot(localStorage,projectStorageKey,snapshot.current)){setNotice(sr?"Osvežite stranicu pre izvoza.":"Reload before exporting.");return;}downloadJson("sapice-projects.json",{version:1,projects});}
  return <section className="section-inline" id="local-projects">
    <h2>{sr?"Moji projekti i održavanje":"My projects and maintenance"}</h2>
    <p>{sr?"Bez naloga i servera. Projekti, troškovi i lični rokovi ostaju u ovom pregledaču. Izvezite rezervnu kopiju pre brisanja podataka. Ovi zapisi nisu dokaz tehničke validacije.":"No account or server. Projects, costs and personal dates stay in this browser. Export a backup before clearing data. These records are not technical validation evidence."}</p>
    <div className="budget-panel">
      <label><span>{sr?"Naziv projekta":"Project name"}</span><input maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label><span>{sr?"Model":"Model"}</span><select value={slug} onChange={e=>setSlug(e.target.value)}>{entries.map(e=><option key={e.slug} value={e.slug}>{sr?e.nameSr:e.nameEn}</option>)}</select></label>
      <label><span>{sr?"Broj skloništa":"Shelter count"}</span><input type="number" min={1} max={100} value={units} onChange={e=>setUnits(Math.max(1,Math.min(100,Math.floor(Number(e.target.value)||1))))}/></label>
      <label><span>{sr?"Valuta evidencije":"Record currency"}</span><select value={currency} onChange={e=>setCurrency(e.target.value as SavedProject["currency"])}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
      <button type="button" disabled={!ready||!selected||!name.trim()||projects.length>=50} onClick={()=>{if(selected){if(save([...projects,{id:crypto.randomUUID(),name:name.trim(),slug:selected.slug,fingerprint:selected.planFingerprint,createdOn:today(),units,currency,nextCheck:"",logs:[]}]))setName("");}}}>{sr?"Sačuvaj projekat":"Save project"}</button>
      <button type="button" disabled={!ready} onClick={backup}>{sr?"Izvezi rezervnu kopiju":"Export backup"}</button>
      <button type="button" onClick={()=>downloadJson("sapice-catalog.json",{version:1,kind:"CATALOG_SUMMARY",entries})}>{sr?"Preuzmi katalog modela (JSON)":"Download model catalog (JSON)"}</button>
      <p className="field-help">{sr?"Katalog sadrži sažetke, materijale i otiske planova, ne kompletne krojne liste; nije javni API.":"The catalog contains summaries, materials and fingerprints, not full cut lists; it is not a public API."}</p>
      <label><span>{sr?"Uvezi rezervnu kopiju (JSON)":"Import backup (JSON)"}</span><input type="file" accept=".json,application/json" disabled={!ready} onChange={async e=>{const file=e.target.files?.[0];setPending(null);if(!file)return;try{if(file.size>5_000_000)throw Error("size");const parsed=parseProjects(JSON.parse(await file.text()));if(!parsed)throw Error("invalid");setPending(parsed);}catch{setNotice(sr?"Nevažeća ili prevelika rezervna kopija.":"Invalid or oversized backup.");}}}/></label>
      {pending&&<div><p>{sr?"Uvoz zamenjuje sve postojeće lokalne projekte. Prvo izvezite rezervnu kopiju.":"Import replaces all existing local projects. Export a backup first."} ({pending.length})</p><button type="button" onClick={()=>{if(save(pending))setPending(null);}}>{sr?"Potvrdi zamenu":"Confirm replacement"}</button><button type="button" onClick={()=>setPending(null)}>{sr?"Otkaži":"Cancel"}</button></div>}
      <p role="status">{notice}</p>
    </div>
    {projects.map(project=><ProjectCard key={project.id} project={project} entry={entries.find(e=>e.slug===project.slug)} locale={locale} update={next=>save(projects.map(p=>p.id===next.id?next:p))} remove={()=>save(projects.filter(p=>p.id!==project.id))}/>)}
  </section>;
}
