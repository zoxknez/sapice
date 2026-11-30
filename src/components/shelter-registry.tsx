"use client";
import {useEffect,useRef,useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import type {CatalogEntry} from "@/lib/catalog/entries";
import {emptyRegistry,parseRegistry,registryKey,findShelter,type ShelterRegistry,type ShelterRecord} from "@/lib/catalog/shelter-registry";
import {shelterPayload,shelterQr,shelterQrSvg} from "@/lib/catalog/shelter-qr";
import {readShelterQr} from "@/lib/catalog/shelter-qr-reader";
import {dateStatus,kinds} from "@/lib/catalog/local-projects";
const localDate=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
function download(name:string,data:string,type:string){
 const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function ShelterRegistryBoard({entries,locale}:{entries:CatalogEntry[];locale:AppLocale}){
 const sr=locale==="sr";
 const [registry,setRegistry]=useState(emptyRegistry),[ready,setReady]=useState(false),[notice,setNotice]=useState("");
 const [name,setName]=useState(""),[slug,setSlug]=useState(entries[0]?.slug??""),[query,setQuery]=useState(""),[selected,setSelected]=useState("");
 const [scanning,setScanning]=useState(false);
 const snapshot=useRef<string|null>(null);
 const [note,setNote]=useState(""),[kind,setKind]=useState<ShelterRecord["logs"][number]["kind"]>("INSPECTION"),[pending,setPending]=useState<ShelterRegistry|null>(null);
 useEffect(()=>{const timer=setTimeout(()=>{try{const raw=localStorage.getItem(registryKey);snapshot.current=raw;const value=raw?parseRegistry(JSON.parse(raw)):emptyRegistry;if(!value)throw Error("invalid");setRegistry(value);setReady(true);}catch{setNotice(sr?"Lokalni registar nije čitljiv; neće biti prepisan.":"Local registry unreadable; it will not be overwritten.");}},0);return()=>clearTimeout(timer);},[sr]);
 function save(next:ShelterRegistry){const checked=parseRegistry(next);if(!ready||!checked){setNotice(sr?"Neispravan zapis ili ograničenje registra.":"Invalid record or registry limit.");return false;}try{
 if(localStorage.getItem(registryKey)!==snapshot.current){setNotice(sr?"Registar je promenjen u drugoj stranici. Osvežite stranicu pre čuvanja.":"Registry changed elsewhere. Reload before saving.");return false;}
 const serialized=JSON.stringify(checked);localStorage.setItem(registryKey,serialized);snapshot.current=serialized;setRegistry(checked);setNotice(sr?"Sačuvano lokalno.":"Saved locally.");return true;}catch{setNotice(sr?"Čuvanje nije uspelo.":"Saving failed.");return false;}}
 useEffect(()=>{
  function changed(event:StorageEvent){if(event.key===registryKey||event.key===null)setNotice(sr?"Registar je promenjen u drugoj stranici. Osvežite stranicu pre čuvanja.":"Registry changed elsewhere. Reload before saving.");}
  window.addEventListener("storage",changed);return()=>window.removeEventListener("storage",changed);
 },[sr]);
 const item=registry.shelters.find(s=>s.id===selected);
 const entry=entries.find(e=>e.slug===slug);
 const current=item&&entries.find(e=>e.slug===item.slug);
 const update=(patch:Partial<ShelterRecord>)=>{if(item)save({...registry,shelters:registry.shelters.map(s=>s.id===item.id?{...s,...patch}:s)});};
 return <section className="section-inline" id="shelter-registry"><h2>{sr?"Registar pojedinačnih skloništa":"Individual shelter registry"}</h2>
  <p>{sr?"Svako izrađeno sklonište dobija trajni nasumični ID i QR oznaku. QR sadrži samo ID, ne adresu, lokaciju ili lične podatke. Nalepnica nije javni link; skenirani tekst nalepite u pretragu registra na uređaju koji ima odgovarajuću kopiju.":"Each built shelter gets a persistent random ID and QR label. The QR contains only the ID, not a location or personal information. It is not a public link; paste scanned text into the registry on a device with the matching copy."}</p>
  <fieldset disabled={!ready} className="budget-panel"><legend>{sr?"Lokalni registar":"Local registry"}</legend>
   <label><span>{sr?"Naziv skloništa":"Shelter name"}</span><input maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
   <label><span>{sr?"Model":"Model"}</span><select value={slug} onChange={e=>setSlug(e.target.value)}>{entries.map(e=><option key={e.slug} value={e.slug}>{sr?e.nameSr:e.nameEn}</option>)}</select></label>
   <button type="button" disabled={!entry||!name.trim()||registry.shelters.length>=250} onClick={()=>{if(!entry)return;const id=crypto.randomUUID();if(save({...registry,shelters:[...registry.shelters,{id,slug:entry.slug,fingerprint:entry.planFingerprint,name:name.trim(),site:"",createdOn:localDate(),nextCheck:"",state:"BUILT",logs:[]}]})){setSelected(id);setName("");setNote("");}}}>{sr?"Evidentiraj izrađeno sklonište":"Register built shelter"}</button>
   <label><span>{sr?"Pronađi po QR tekstu ili ID-u":"Find by QR text or ID"}</span><input maxLength={80} value={query} onChange={e=>setQuery(e.target.value)}/></label>
   <button type="button" onClick={()=>{const found=findShelter(registry,query);if(found){setSelected(found.id);setNote("");setNotice(sr?"Sklonište pronađeno.":"Shelter found.");}else setNotice(sr?"Nije pronađeno u ovom registru.":"Not found in this registry.");}}>{sr?"Pronađi":"Find"}</button>
   <label><span>{sr?"Pročitaj QR sa fotografije (PNG/JPEG/WebP)":"Read QR from a photo (PNG/JPEG/WebP)"}</span><input type="file" accept="image/png,image/jpeg,image/webp" capture="environment" disabled={scanning} onChange={async e=>{
     const file=e.target.files?.[0];e.target.value="";if(!file)return;
     setScanning(true);
     try{
       const result=await readShelterQr(file);
       if(result.status==="OK"){setQuery(result.payload);const found=findShelter(registry,result.payload);if(found){setSelected(found.id);setNote("");setNotice(sr?"Sklonište pronađeno.":"Shelter found.");}else setNotice(sr?"QR pročitan, ali ID nije u ovom registru.":"QR read, but ID is not in this registry.");}
       else setNotice(result.status==="UNSUPPORTED"?(sr?"Pregledač ne podržava lokalno čitanje QR-a. Unesite tekst ručno.":"Browser does not support local QR reading. Enter text manually."):(sr?"Nije pronađen jedan važeći QR identifikator. Proverite fotografiju.":"No single valid shelter QR identifier found. Check the photo."));
     }finally{setScanning(false);}
   }}/></label>
   <p>{sr?"Fotografija se obrađuje lokalno. Podrška zavisi od pregledača; ručni unos je uvek dostupan.":"Photo is processed locally. Browser support varies; manual entry is always available."}</p>
   <p><a className="standalone-link" href="/offline-inspection.html">{sr?"Otvori offline pregled registra":"Open offline registry inspection view"}</a></p>
   <label><span>{sr?"Sačuvana skloništa":"Saved shelters"} ({registry.shelters.length}/250)</span><select value={selected} onChange={e=>{setSelected(e.target.value);setNote("");}}><option value="">—</option>{registry.shelters.map(s=><option value={s.id} key={s.id}>{s.name} · {s.id.slice(0,8)}</option>)}</select></label>
   {item&&<div key={item.id}>
    <h3>{item.name}</h3><p><code>{shelterPayload(item.id)}</code></p><p>{item.slug} · {item.fingerprint} {current?.planFingerprint!==item.fingerprint&&(sr?" · druga verzija ili model nedostaje":" · different version or missing model")}</p>
    <svg viewBox="0 0 37 37" width="185" height="185" shapeRendering="crispEdges" role="img" aria-label={"QR "+item.id}><rect width="37" height="37" fill="white"/>{shelterQr(item.id).flatMap((row,y)=>row.map((v,x)=>v?<rect key={x+":"+y} x={x+4} y={y+4} width="1" height="1" fill="black"/>:null))}</svg>
    <button type="button" onClick={()=>download("sapice-"+item.id+".svg",shelterQrSvg(item.id),"image/svg+xml")}>{sr?"Preuzmi QR nalepnicu (SVG)":"Download QR label (SVG)"}</button>
    <label><span>{sr?"Interna oznaka lokacije (opciono)":"Private site label (optional)"}</span><input maxLength={120} value={item.site} onChange={e=>update({site:e.target.value})}/></label>
    <label><span>{sr?"Status":"Status"}</span><select value={item.state} onChange={e=>update({state:e.target.value as ShelterRecord["state"]})}><option value="BUILT">{sr?"Izrađeno":"Built"}</option><option value="INSTALLED">{sr?"Postavljeno":"Installed"}</option><option value="RETIRED">{sr?"Povučeno":"Retired"}</option></select></label>
    <label><span>{sr?"Sledeći pregled":"Next inspection"}</span><input type="date" value={item.nextCheck} onChange={e=>update({nextCheck:e.target.value})}/></label>
    <p>{sr?"Status pregleda":"Inspection status"}: {({NOT_SET:sr?"Nije zakazano":"Not scheduled",OVERDUE:sr?"Rok prošao":"Overdue",TODAY:sr?"Danas":"Today",UPCOMING:sr?"Predstoji":"Upcoming"})[dateStatus(item.nextCheck,localDate())]}</p>
    <label><span>{sr?"Vrsta održavanja":"Maintenance type"}</span><select value={kind} onChange={e=>setKind(e.target.value as typeof kind)}>{kinds.map(k=><option key={k} value={k}>{({INSPECTION:sr?"Pregled":"Inspection",CLEANING:sr?"Čišćenje":"Cleaning",REPAIR:sr?"Popravka":"Repair",BEDDING:sr?"Prostirka":"Bedding",OTHER:sr?"Ostalo":"Other"})[k]}</option>)}</select></label>
    <label><span>{sr?"Napomena":"Note"}</span><textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>
    <button type="button" disabled={!note.trim()||item.logs.length>=100} onClick={()=>{if(save({...registry,shelters:registry.shelters.map(s=>s.id===item.id?{...s,logs:[...s.logs,{id:crypto.randomUUID(),date:localDate(),kind,note:note.trim()}]}:s)}))setNote("");}}>{sr?"Dodaj servisni zapis":"Add maintenance record"}</button>
    <ul>{item.logs.map(l=><li key={l.id}>{l.date} · {l.kind} · {l.note}</li>)}</ul>
    <button type="button" onClick={()=>{if(confirm(sr?"Trajno ukloniti lokalni zapis i istoriju?":"Permanently delete local record and history?")&&save({...registry,shelters:registry.shelters.filter(s=>s.id!==item.id)}))setSelected("");}}>{sr?"Ukloni zapis":"Delete record"}</button>
   </div>}
   <button type="button" onClick={()=>download("sapice-shelter-registry.json",JSON.stringify(registry,null,2),"application/json")}>{sr?"Izvezi registar (JSON)":"Export registry (JSON)"}</button>
   <label><span>{sr?"Uvezi registar":"Import registry"}</span><input type="file" accept=".json,application/json" onChange={async e=>{const f=e.target.files?.[0];setPending(null);if(!f)return;try{if(f.size>2_000_000)throw Error("size");const data=parseRegistry(JSON.parse(await f.text()));if(!data)throw Error("invalid");setPending(data);}catch{setNotice(sr?"Nevažeća datoteka.":"Invalid file.");}}}/></label>
   {pending&&<div><p>{sr?"Zameni ceo registar uvezenom kopijom?":"Replace the entire registry with imported copy?"} ({pending.shelters.length})</p><button type="button" onClick={()=>{if(save(pending)){setSelected("");setNote("");setPending(null);}}}>{sr?"Potvrdi zamenu":"Confirm replacement"}</button><button type="button" onClick={()=>setPending(null)}>{sr?"Otkaži":"Cancel"}</button></div>}
  </fieldset><p role="status">{notice}</p><p>{sr?"Registar je lokalni, nije sinhronizovan sa brojačem akcije. JSON može sadržati interne oznake lokacija; čuvajte kopiju privatno. Zapisi nisu dokaz fizičke validacije.":"Registry is local and not synchronized with action counts. JSON can contain private site labels; keep backups private. Records are not physical validation evidence."}</p>
 </section>;
}
