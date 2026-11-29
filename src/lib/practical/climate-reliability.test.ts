import {describe,expect,it} from "vitest";
import {summarizePower,readPowerResponse,MAX_POWER_BYTES} from "@/lib/practical/climate";
const raw=(parameter:Record<string,unknown>)=>({properties:{parameter}});
describe("annual climate input reliability",()=>{
 it("counts calendar coverage even for missing parameters and sentinels",()=>{
  const result=summarizePower(raw({T2M_MIN:{"20250101":-5,"20250102":-999,"20250103":1}}))!;
  expect(result[0]).toMatchObject({valid:2,expected:365,mean:-2});
  expect(result[1]).toMatchObject({valid:0,expected:365,min:null,mean:null});
  expect(summarizePower(raw({RH2M:{"20240229":80}}))?.[2].expected).toBe(366);
 });
 it("rejects malformed dates and mixed or mismatched years",()=>{
  for(const day of ["20250229","20250431","20250001","20250100","2025-01-01"])expect(summarizePower(raw({RH2M:{[day]:80}}))).toBeNull();
  expect(summarizePower(raw({RH2M:{"20240101":80,"20250101":70}}))).toBeNull();
  expect(summarizePower(raw({RH2M:{"20240101":80}}),2025)).toBeNull();
  expect(summarizePower(raw({RH2M:{"20250101":"80"}}))).toBeNull();
  expect(summarizePower(raw({RH2M:{"20250101":80},T2M_MIN:null}))).toBeNull();
 });
 it("reads valid bounded JSON and rejects oversized or malformed bodies",async()=>{
  await expect(readPowerResponse(new Response('{"ok":true}'))).resolves.toEqual({ok:true});
  await expect(readPowerResponse(new Response("{}",{headers:{"content-length":String(MAX_POWER_BYTES+1)}}))).rejects.toThrow("Too large");
  await expect(readPowerResponse(new Response(new Uint8Array(MAX_POWER_BYTES+1)))).rejects.toThrow("Too large");
  await expect(readPowerResponse(new Response("{broken"))).rejects.toThrow();
  await expect(readPowerResponse(new Response("{}",{status:503}))).rejects.toThrow();
 });
});
