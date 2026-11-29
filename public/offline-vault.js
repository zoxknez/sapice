/* Standalone local archive reader, independent of Next.js hydration. */
"use strict";
const statusEl=document.getElementById("status"),list=document.getElementById("archives"),refresh=document.getElementById("refresh");
const status=(text)=>{statusEl.textContent=text;};
function openVault(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open("sapice-archives",1);
  req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains("metadata"))db.createObjectStore("metadata",{keyPath:"id"});if(!db.objectStoreNames.contains("archives"))db.createObjectStore("archives");};
  let blocked=false;
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>{blocked=true;reject(Error("Blocked"));};
  req.onsuccess=()=>{const db=req.result;if(blocked){db.close();return;}db.onversionchange=()=>db.close();resolve(db);};
 });
}
async function transaction(stores,mode,fn){
 const db=await openVault();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(stores,mode);
  let result;
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(tx.error||Error("Transaction aborted"));
  try{const req=fn(tx);if(req)req.onsuccess=()=>{result=req.result;};}catch(error){try{tx.abort();}catch{/* already inactive */}reject(error);}
 });}finally{db.close();}
}
function validMeta(m){return m&&typeof m.id==="string"&&/^[a-zA-Z0-9_-]{1,180}$/.test(m.id)&&typeof m.filename==="string"&&/^[a-zA-Z0-9_-]{1,200}\.zip$/.test(m.filename)&&Number.isInteger(m.bytes)&&m.bytes>=22&&m.bytes<=64000000&&typeof m.createdAt==="string"&&Number.isFinite(Date.parse(m.createdAt))&&["sr","en"].includes(m.locale);}
function sameMeta(a,b){return validMeta(a)&&a.id===b.id&&a.filename===b.filename&&a.bytes===b.bytes&&a.createdAt===b.createdAt&&a.locale===b.locale;}
async function accessArchive(meta,remove){
 const db=await openVault();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(["metadata","archives"],remove?"readwrite":"readonly");
  const metadata=tx.objectStore("metadata"),archives=tx.objectStore("archives");
  let result,reason="Archive unavailable or changed";
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(Error(reason));
  const read=metadata.get(meta.id);
  read.onsuccess=()=>{
   try{
    if(!sameMeta(read.result,meta)){tx.abort();return;}
    if(remove){metadata.delete(meta.id);archives.delete(meta.id);return;}
    const file=archives.get(meta.id);
    file.onsuccess=()=>{
     const blob=file.result;
     if(!(blob instanceof Blob)||blob.size!==meta.bytes){tx.abort();return;}
     result=blob;
    };
   }catch{reason="Archive operation failed";try{tx.abort();}catch{reject(Error(reason));}}
  };
 });}finally{db.close();}
}
function button(text,fn){const el=document.createElement("button");el.type="button";el.textContent=text;el.addEventListener("click",async()=>{el.disabled=true;try{await fn();}catch{status("Operacija nije uspela. / Operation failed.");}finally{el.disabled=false;}});return el;}
async function load(){
 refresh.disabled=true;list.replaceChildren();
 try{
  const rows=await transaction(["metadata"],"readonly",tx=>tx.objectStore("metadata").getAll());
  const valid=rows.filter(validMeta).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  status(valid.length+" / 20 paketa / packages · "+(valid.reduce((n,m)=>n+m.bytes,0)/1048576).toFixed(2)+" MiB"+(rows.length!==valid.length?" · Nečitljivi zapisi / Unreadable records: "+(rows.length-valid.length):""));
  for(const m of valid){
   const article=document.createElement("article"),name=document.createElement("strong"),details=document.createElement("p");
   name.textContent=m.filename;details.textContent=(m.bytes/1048576).toFixed(2)+" MiB · "+m.createdAt.slice(0,10);
   article.append(name,details,button("Preuzmi / Download",async()=>{
    const blob=await accessArchive(m,false);
    if(!(blob instanceof Blob)||blob.size!==m.bytes)throw Error("Missing or invalid archive");
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=m.filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   }),button("Obriši / Delete",async()=>{
    if(!confirm("Obrisati ovaj lokalni paket? / Delete this local package?"))return;
    await accessArchive(m,true);
    await load();
   }));list.append(article);
  }
  if(!valid.length){const p=document.createElement("p");p.textContent="Nema sačuvanih paketa. / No saved packages.";list.append(p);}
 }catch{status("Lokalno skladište nije dostupno. / Local storage unavailable.");}
 finally{refresh.disabled=false;}
}
refresh.addEventListener("click",()=>void load());void load();