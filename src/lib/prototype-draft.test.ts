import {describe,expect,it} from "vitest";
import {initialState,parseEvidenceDraft,evidenceMeasurementsValid} from "@/lib/prototype-draft";
describe("prototype drafts",()=>{
 it("preserves valid historical partial records without inventing observations",()=>{
  const data=parseEvidenceDraft({prototypeId:"P-1",checklist:{structureStable:true}})!;
  expect(data.prototypeId).toBe("P-1");
  expect(data.checklist.structureStable).toBe(true);
  expect(data.checklist.noSharpEdges).toBe(false);
  expect(data.insideTempC).toBe("");
 });
 it("rejects invalid and overlong fields and nonboolean observation flags",()=>{
  for(const value of [null,[],{prototypeId:12},{checklist:{structureStable:"false"}},{checklist:[]},{observationNotes:"x".repeat(10001)}])expect(parseEvidenceDraft(value)).toBeNull();
 });
 it("allows missing measurements but rejects impossible values and reversed dates",()=>{
  const state=initialState();
  expect(evidenceMeasurementsValid(state)).toBe(true);
  expect(evidenceMeasurementsValid({...state,insideRhPct:"100",outsideTempC:"-20",observationHours:"0"})).toBe(true);
  for(const patch of [{insideRhPct:"101"},{insideRhPct:"-1"},{insideRhPct:"Infinity"},{insideRhPct:" "},{insideRhPct:"0x10"},{insideRhPct:"0b1"},{outsideTempC:"-274"},{observationHours:"-1"},{buildDate:"2026-02-30"},{buildDate:"2026-12-01",observationDate:"2026-11-29"}])expect(evidenceMeasurementsValid({...state,...patch})).toBe(false);
 });
});
