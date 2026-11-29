import {describe,expect,it} from "vitest";
import {extractShelterQr} from "@/lib/catalog/shelter-qr-reader";
import {timberPreview} from "@/lib/practical/timber-preview";
import {compilePracticalModel} from "@/lib/practical/compiler";
import {practicalModels} from "@/data/practical-models";
import {panelAssembly} from "@/lib/practical/panel-assembly";
import {assemblyDiagnostics} from "@/lib/practical/assembly-diagnostics";
import {parseCoreBackup} from "@/lib/catalog/core-backup";
const a="SAPICE:12345678-1234-4234-8234-123456789abc";
const b="SAPICE:00000000-0000-4000-8000-000000000000";
describe("local QR photo reader",()=>{
 it("accepts one distinct valid shelter payload only",()=>{
  expect(extractShelterQr([a])).toBe(a);
  expect(extractShelterQr([a,a])).toBe(a);
  expect(extractShelterQr([a,b])).toBeNull();
  expect(extractShelterQr(["https://example.com"])).toBeNull();
  expect(extractShelterQr(["SAPICE:invalid"])).toBeNull();
  expect(extractShelterQr([])).toBeNull();
 });
});
describe("compiler-derived timber schematic",()=>{
 it("uses finite compiler timber dimensions and never exceeds listed quantity",()=>{
  let count=0;
  for(const model of practicalModels){
   const plan=compilePracticalModel(model),parts=timberPreview(plan);
   count+=parts.length;
   expect(new Set(parts.map(p=>p.id)).size).toBe(parts.length);
   for(const p of parts){
    const source=plan.linearParts.find(l=>l.id===p.sourceId)!;
    expect(source).toBeTruthy();
    expect(p.size.map(n=>Math.round(n*1000)).sort((x,y)=>x-y)).toEqual([...source.profileMm,source.lengthMm].map(Math.round).sort((x,y)=>x-y));
    expect(p.center.every(Number.isFinite)).toBe(true);
    expect(parts.filter(q=>q.sourceId===p.sourceId).length).toBeLessThanOrEqual(source.quantity);
   }
  }
  expect(count).toBeGreaterThan(0);
 });
 it("classifies rectangular overlaps as a subset of oriented candidates",()=>{
  const pieces=practicalModels.map(compilePracticalModel).map(panelAssembly).find(p=>p&&p.length>1);
  if(!pieces)throw Error("Missing panel assembly");
  const report=assemblyDiagnostics(pieces);
  expect(report.rectangularCount).toBeLessThanOrEqual(report.orientedCount);
  expect(report.rectangularCount).toBe(report.possible.filter(p=>p.rectangularOverlap).length);
 });
});
describe("core backup compatibility",()=>{
 it("accepts registry-only copies without changing schema version",()=>{
  const input={version:1,registry:{version:1,shelters:[]}};
  expect(parseCoreBackup(input)).toEqual(input);
  expect(parseCoreBackup({version:1,registry:{version:1,shelters:[{}]}})).toBeNull();
 });
});
