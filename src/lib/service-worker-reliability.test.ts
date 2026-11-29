import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {describe,expect,it} from "vitest";
type FetchEvent={request:{url:string;method:string;destination:string;mode:string;headers:Headers};respondWith:(response:Promise<Response>)=>void};
const source=readFileSync("public/sw.js","utf8");
describe("service worker cache failure isolation",()=>{
 for(const [path,destination,mode] of [
  ["/offline-inspection.js","script","same-origin"],
  ["/_next/static/chunk.js","script","same-origin"],
  ["/sr/modeli","document","navigate"]
 ]){
  it("retains network and controlled offline fallback for "+path,async()=>{
   const handlers:Record<string,(event:FetchEvent)=>void>={};
   let online=true;
   const response=new Response("network",{status:200});
   runInNewContext(source,{
    self:{location:{origin:"https://example.test"},addEventListener:(type:string,fn:(event:FetchEvent)=>void)=>{handlers[type]=fn;}},
    caches:{open:async()=>{throw Error("Storage denied");}},
    fetch:async()=>{if(!online)throw Error("Offline");return response;},
    Response,URL
   });
   const run=()=>new Promise<Response>((resolve,reject)=>{
    handlers.fetch({request:{url:"https://example.test"+path,method:"GET",destination,mode,headers:new Headers()},respondWith:pending=>{void pending.then(resolve,reject);}});
   });
   expect(await run()).toBe(response);
   online=false;
   expect((await run()).status).toBe(503);
  });
 }
});
