import {describe,expect,it} from "vitest";
import {practicalDrawingScale} from "@/lib/practical/drawing-scale";
import {practicalModels} from "@/data/practical-models";
import {compilePracticalModel} from "@/lib/practical/compiler";
describe("practical drawing bounds",()=>{
 it("keeps all existing model envelopes and their lower dimension marks inside the drawing frame",()=>{
  for(const model of practicalModels){
   const e=compilePracticalModel(model).envelope,s=practicalDrawingScale(e);
   expect(s,model.slug).toBeGreaterThan(0);
   expect(e.widthMm*s,model.slug).toBeLessThanOrEqual(300.000001);
   expect((Math.max(e.frontHeightMm,e.rearHeightMm)+e.groundClearanceMm)*s,model.slug).toBeLessThanOrEqual(220.000001);
   expect(360+e.depthMm*s+31,model.slug).toBeLessThanOrEqual(624);
  }
 });
 it("reserves lower dimension space for deep plans",()=>{
  const s=practicalDrawingScale({widthMm:600,depthMm:1600,frontHeightMm:600,rearHeightMm:500,groundClearanceMm:0});
  expect(1600*s).toBeCloseTo(220);
 });
});
