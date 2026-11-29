/** Minimal deterministic ZIP32 (STORE, UTF-8 filenames, CRC-32). No dependency or network.
 * Only safe relative paths; bounded archive size; no ZIP64 or compression.
 */
export type ArchiveFile={name:string;data:string|Uint8Array};
const encoder=new TextEncoder();
export function crc32(bytes:Uint8Array){
  let crc=0xffffffff;
  for(const b of bytes){crc^=b;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  return (crc^0xffffffff)>>>0;
}
export function createStoredZip(files:readonly ArchiveFile[]):Uint8Array<ArrayBuffer>{
  if(!files.length||files.length>2000)throw Error("Invalid archive file count");
  const names=new Set<string>();
  const items=files.map(file=>{
    if(!/^[a-zA-Z0-9_.\/-]+$/.test(file.name)||file.name.split("/").some(p=>!p||p==="."||p==="..")||names.has(file.name))throw Error("Invalid archive path");
    names.add(file.name);
    const name=encoder.encode(file.name),data=typeof file.data==="string"?encoder.encode(file.data):file.data;
    if(name.length>200||data.length>32_000_000)throw Error("Archive entry too large");
    return {name,data,crc:crc32(data),offset:0};
  });
  const localLength=items.reduce((n,f)=>n+30+f.name.length+f.data.length,0);
  const centralLength=items.reduce((n,f)=>n+46+f.name.length,0);
  if(localLength+centralLength>64_000_000)throw Error("Archive too large");
  const bytes=new Uint8Array(localLength+centralLength+22);
  const view=new DataView(bytes.buffer);
  let cursor=0;
  const u16=(n:number)=>{view.setUint16(cursor,n,true);cursor+=2;};
  const u32=(n:number)=>{view.setUint32(cursor,n,true);cursor+=4;};
  const copy=(data:Uint8Array)=>{bytes.set(data,cursor);cursor+=data.length;};
  for(const f of items){
    f.offset=cursor;u32(0x04034b50);u16(20);u16(0x800);u16(0);u16(0);u16(33);u32(f.crc);u32(f.data.length);u32(f.data.length);u16(f.name.length);u16(0);copy(f.name);copy(f.data);
  }
  for(const f of items){
    u32(0x02014b50);u16(20);u16(20);u16(0x800);u16(0);u16(0);u16(33);u32(f.crc);u32(f.data.length);u32(f.data.length);u16(f.name.length);u16(0);u16(0);u16(0);u16(0);u32(0);u32(f.offset);copy(f.name);
  }
  u32(0x06054b50);u16(0);u16(0);u16(items.length);u16(items.length);u32(centralLength);u32(localLength);u16(0);
  return bytes;
}
