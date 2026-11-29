import {describe,expect,it} from "vitest";
import {shelterQr,shelterQrSvg,shelterPayload} from "@/lib/catalog/shelter-qr";
import {emptyRegistry,findShelter,parseRegistry} from "@/lib/catalog/shelter-registry";
import {assemblyDiagnostics} from "@/lib/practical/assembly-diagnostics";
import {panelAssembly} from "@/lib/practical/panel-assembly";
import {compilePracticalModel} from "@/lib/practical/compiler";
import {practicalModels} from "@/data/practical-models";
const id="12345678-1234-4234-8234-123456789abc";

describe("restricted shelter QR",()=>{
 it("matches an independently generated version 3-L byte-mode mask-0 reference matrix",()=>{
  const matrix=shelterQr(id);
  expect(matrix).toHaveLength(29);
  expect(matrix.every(row=>row.length===29)).toBe(true);
  let hash=0x811c9dc5;
  for(const row of matrix)for(const bit of row)hash=Math.imul(hash^Number(bit),0x01000193);
  expect(hash>>>0).toBe(0xebc3c431);
  expect(shelterQrSvg(id)).toContain('viewBox="0 0 37 37"');
  expect(shelterPayload(id)).toBe("SAPICE:"+id);
  expect(()=>shelterQr("../not-an-id")).toThrow();
 });
});
describe("individual shelter registry",()=>{
 const record={id,slug:"example",fingerprint:"abcdef",name:"Shelter A",site:"Internal site",createdOn:"2026-11-29",nextCheck:"2026-12-15",state:"BUILT" as const,logs:[]};
 it("validates dates, identity and maintenance history without resolving remote data",()=>{
  const reg=parseRegistry({...emptyRegistry,shelters:[record]})!;
  expect(findShelter(reg,"SAPICE:"+id)).toEqual(record);
  expect(findShelter(reg,"https://example.com")).toBeNull();
  expect(parseRegistry({...reg,shelters:[record,record]})).toBeNull();
  expect(parseRegistry({...reg,shelters:[{...record,createdOn:"2026-02-30"}]})).toBeNull();
  expect(parseRegistry({...reg,shelters:[{...record,state:"INVALID"}]})).toBeNull();
 });
});
describe("oriented assembly bounds",()=>{
 it("reports finite dimensions and a subset of broad-phase candidates",()=>{
  const pieces=practicalModels.map(compilePracticalModel).map(panelAssembly).find(p=>p&&p.length>1);
  expect(pieces).toBeTruthy();
  if(!pieces)return;
  const d=assemblyDiagnostics(pieces);
  expect(d.sizeMm.every(x=>Number.isFinite(x)&&x>0)).toBe(true);
  expect(d.orientedCount).toBe(d.possible.filter(x=>x.orientedCandidate).length);
  expect(d.orientedCount).toBeLessThanOrEqual(d.possible.length);
  expect(d.possible.every(x=>x.a!==x.b&&x.overlapMm.every(v=>Number.isFinite(v)&&v>1))).toBe(true);
 });
});
