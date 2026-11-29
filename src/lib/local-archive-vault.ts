/** Versioned, bounded local package vault. No upload, synchronization or runtime service.
 * Keep metadata separate from blobs so listing does not load every archive into memory.
 * The standalone public/offline-vault.js shares the same schema.
 */
export type ArchiveMeta={id:string;filename:string;bytes:number;createdAt:string;locale:"sr"|"en"};
const DB="sapice-archives";
const VERSION=1;
const MAX_RECORDS=20;
const MAX_BYTES=128*1024*1024;
export function validArchiveIdentity(id:string,filename:string){
 return /^[a-zA-Z0-9_-]{1,180}$/.test(id)&&/^[a-zA-Z0-9_-]{1,200}\.zip$/.test(filename);
}
function openVault():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB,VERSION);
  req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains("metadata"))db.createObjectStore("metadata",{keyPath:"id"});if(!db.objectStoreNames.contains("archives"))db.createObjectStore("archives");};
  let blocked=false;
  req.onerror=()=>reject(req.error??Error("Open failed"));
  req.onblocked=()=>{blocked=true;reject(Error("Vault blocked"));};
  req.onsuccess=()=>{const db=req.result;if(blocked){db.close();return;}db.onversionchange=()=>db.close();resolve(db);};
 });
}
export async function saveArchive(id:string,filename:string,locale:"sr"|"en",blob:Blob):Promise<ArchiveMeta>{
 if(!validArchiveIdentity(id,filename)||blob.size<22||blob.size>64_000_000||!["sr","en"].includes(locale))throw Error("Invalid archive");
 const db=await openVault();
 try{return await new Promise<ArchiveMeta>((resolve,reject)=>{
   const tx=db.transaction(["metadata","archives"],"readwrite");
   const metaStore=tx.objectStore("metadata"),archiveStore=tx.objectStore("archives");
   const meta:ArchiveMeta={id,filename,bytes:blob.size,createdAt:new Date().toISOString(),locale};
   let reason="Archive transaction failed";
   tx.oncomplete=()=>resolve(meta);
   tx.onabort=()=>reject(Error(reason));
   tx.onerror=()=>{reason=tx.error?.message??reason;};
   const read=metaStore.getAll();
   read.onsuccess=()=>{
    const old=(read.result as ArchiveMeta[]).filter(m=>m.id!==id);
    if(old.length>=MAX_RECORDS||old.reduce((n,m)=>n+m.bytes,0)+blob.size>MAX_BYTES){reason="Archive vault limit";tx.abort();return;}
    metaStore.put(meta);archiveStore.put(blob,id);
   };
 });}finally{db.close();}
}
