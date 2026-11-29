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
let raw=null,records=[];
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
function line(parent,tag,value){const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;}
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
  list.append(card);
 }
}
function load(){raw=null;records=[];exportButton.disabled=true;try{const value=localStorage.getItem(key);if(value===null){raw=JSON.stringify({version:1,shelters:[]});}else{if(new TextEncoder().encode(value).length>2000000)throw Error("size");const data=JSON.parse(value);if(!valid(data))throw Error("invalid");records=data.shelters;raw=value;}exportButton.disabled=false;}catch{/* read-only, never overwrite */}render();}
query.addEventListener("input",render);filter.addEventListener("change",render);document.getElementById("refresh").addEventListener("click",load);window.addEventListener("storage",e=>{if(e.key===key||e.key===null)load();});
exportButton.addEventListener("click",()=>{if(raw===null)return;const url=URL.createObjectURL(new Blob([raw],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="sapice-shelter-registry.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});load();