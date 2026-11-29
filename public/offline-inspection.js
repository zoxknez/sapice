"use strict";
const key="sapice:shelter-registry:v1",query=document.getElementById("query"),filter=document.getElementById("filter"),status=document.getElementById("status"),list=document.getElementById("records"),exportButton=document.getElementById("export");
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const safeKey=/^[a-zA-Z0-9_-]{1,100}$/;
const str=(v,n)=>typeof v==="string"&&v.length<=n;
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
const unique=a=>new Set(a.map(v=>v.id)).size===a.length;
function valid(data){
 return data&&data.version===1&&Array.isArray(data.shelters)&&data.shelters.length<=250&&data.shelters.every(s=>s&&typeof s.id==="string"&&uuid.test(s.id)&&typeof s.slug==="string"&&safeKey.test(s.slug)&&typeof s.fingerprint==="string"&&safeKey.test(s.fingerprint)&&str(s.name,100)&&s.name.trim()&&str(s.site,120)&&date(s.createdOn)&&(s.nextCheck===""||date(s.nextCheck))&&["BUILT","INSTALLED","RETIRED"].includes(s.state)&&Array.isArray(s.logs)&&s.logs.length<=100&&s.logs.every(l=>l&&typeof l.id==="string"&&uuid.test(l.id)&&date(l.date)&&["INSPECTION","CLEANING","REPAIR","BEDDING","OTHER"].includes(l.kind)&&str(l.note,500))&&unique(s.logs))&&unique(data.shelters);
}
let raw=null,records=[],snapshot=null;
const message=document.getElementById("message");
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
function line(parent,tag,value){const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;}
function saveMaintenance(id,kind,note,nextCheck,expected){
 if(raw===null)return "INVALID";
 try{
  // Re-read at submit. Reject a stale editor instead of replacing another tab's changes.
  const current=localStorage.getItem(key);
  if(current!==expected)return "STALE";
  if(current===null)return "INVALID";
  const data=JSON.parse(current);
  if(!valid(data))return "INVALID";
  const item=data.shelters.find(s=>s.id===id);
  if(!item||item.state==="RETIRED"||item.logs.length>=100||!note.trim()||note.length>500||!["INSPECTION","CLEANING","REPAIR","BEDDING","OTHER"].includes(kind)||(nextCheck!==""&&!date(nextCheck)))return "INVALID";
  item.logs.push({id:crypto.randomUUID(),date:today(),kind,note:note.trim()});
  item.nextCheck=nextCheck;
  if(!valid(data))return "INVALID";
  const serialized=JSON.stringify(data);
  if(new TextEncoder().encode(serialized).length>2000000)return "LIMIT";
  localStorage.setItem(key,serialized);
  return "OK";
 }catch{return "FAILED";}
}
function field(parent,text,element){
 const label=document.createElement("label");
 label.append(document.createTextNode(text+" "),element);parent.append(label);
 return element;
}
function editor(card,s){
 if(s.state==="RETIRED"||s.logs.length>=100)return;
 const expected=snapshot;
 const details=document.createElement("details");line(details,"summary","Dodaj servisni zapis / Add maintenance record");
 const form=document.createElement("form");
 const kind=field(form,"Vrsta / Type",document.createElement("select"));
 for(const [value,label] of [["INSPECTION","Pregled / Inspection"],["CLEANING","Čišćenje / Cleaning"],["REPAIR","Popravka / Repair"],["BEDDING","Prostirka / Bedding"],["OTHER","Ostalo / Other"]]){const option=document.createElement("option");option.value=value;option.textContent=label;kind.append(option);}
 const note=field(form,"Napomena / Note",document.createElement("textarea"));note.maxLength=500;note.required=true;
 const next=field(form,"Sledeći pregled / Next inspection",document.createElement("input"));next.type="date";next.value=s.nextCheck;
 const button=document.createElement("button");button.type="submit";button.textContent="Sačuvaj lokalno / Save locally";form.append(button);
 form.addEventListener("submit",event=>{
  event.preventDefault();
  const result=saveMaintenance(s.id,kind.value,note.value,next.value,expected);
  if(result==="OK"){message.textContent="Zapis sačuvan lokalno. / Record saved locally.";load();}
  else if(result==="STALE"){message.textContent="Registar je promenjen u drugoj stranici. Kopirajte napomenu, osvežite i pokušajte ponovo. / Registry changed elsewhere. Copy your note, refresh and retry.";}
  else{message.textContent="Čuvanje nije uspelo: "+result+" / Save failed: "+result;}
 });
 details.append(form);card.append(details);
}
function render(){
 list.replaceChildren();
 if(raw===null){status.textContent="Registar nije dostupan ili nije čitljiv. / Registry unavailable or unreadable.";return;}
 const q=query.value.trim().toLowerCase().replace(/^sapice:/,""),now=today();
 const due=s=>s.state!=="RETIRED"&&s.nextCheck!==""&&s.nextCheck<=now;
 const items=records.filter(s=>(!q||s.id.includes(q)||s.name.toLowerCase().includes(q))&&(filter.value==="all"||filter.value==="due"&&due(s)||filter.value==="unset"&&s.state!=="RETIRED"&&!s.nextCheck)).sort((a,b)=>Number(due(b))-Number(due(a))||a.name.localeCompare(b.name));
 status.textContent=items.length+" / "+records.length+" · "+records.filter(due).length+" dospelo / due";
 for(const s of items){
  const card=document.createElement("article");line(card,"h2",s.name);line(card,"p","SAPICE:"+s.id);line(card,"small",s.slug+" · "+s.fingerprint);line(card,"p",s.state+" · "+s.site);
  line(card,"p","Sledeći pregled / Next inspection: "+(s.nextCheck||"—")+(due(s)?" · Dospelo / Due":""));
  if(s.logs.length){const details=document.createElement("details");line(details,"summary","Servisni zapisi / Maintenance ("+s.logs.length+")");const ul=document.createElement("ul");for(const l of [...s.logs].reverse())line(ul,"li",l.date+" · "+l.kind+" · "+l.note);details.append(ul);card.append(details);}
  editor(card,s);
  list.append(card);
 }
}
function load(){raw=null;snapshot=null;records=[];exportButton.disabled=true;try{const value=localStorage.getItem(key);snapshot=value;if(value===null){raw=JSON.stringify({version:1,shelters:[]});}else{if(new TextEncoder().encode(value).length>2000000)throw Error("size");const data=JSON.parse(value);if(!valid(data))throw Error("invalid");records=data.shelters;raw=value;}exportButton.disabled=false;}catch{/* invalid data must never be overwritten */}render();}
query.addEventListener("input",render);filter.addEventListener("change",render);document.getElementById("refresh").addEventListener("click",load);window.addEventListener("storage",e=>{if(e.key===key||e.key===null){message.textContent="Registar je promenjen u drugoj stranici; osvežite pre uređivanja. / Registry changed elsewhere; refresh before editing.";}});
exportButton.addEventListener("click",()=>{if(raw===null)return;try{if(localStorage.getItem(key)!==snapshot){message.textContent="Osvežite registar pre izvoza. / Refresh the registry before exporting.";return;}}catch{message.textContent="Skladište nije dostupno. / Storage unavailable.";return;}const url=URL.createObjectURL(new Blob([raw],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="sapice-shelter-registry.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});load();