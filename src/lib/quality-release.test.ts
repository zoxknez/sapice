import {describe,expect,it} from "vitest";
import {catalogEntries,catalogEntry} from "@/lib/catalog/entries";
import {practicalModels} from "@/data/practical-models";
import {shelterModels} from "@/data/models";
import {compilePracticalModel} from "@/lib/practical/compiler";
import {compileShelterModel} from "@/lib/compiler";
import {validateShelterModel} from "@/lib/validation";
import {auditLayout} from "@/lib/layout-audit";
import {packCutParts} from "@/lib/nesting";
import {budgetEstimate,emptyPriceProfile} from "@/lib/catalog/budget";
import {inventoryReport,emptyWorkshop,parseWorkshop} from "@/lib/catalog/inventory";
import {paretoFrontier} from "@/lib/catalog/pareto";
import {beamScenario,momentScenario} from "@/lib/practical/static-scenarios";
import {twoNodeScenario} from "@/lib/practical/two-node-thermal";
import {parseCoreBackup,restoreCoreBackup,collectCoreBackup} from "@/lib/catalog/core-backup";
import {projectFiles} from "@/lib/practical/project-package";
import {createStoredZip} from "@/lib/local-zip";

describe("full catalog consistency",()=>{
 const entries=catalogEntries();
 it("keeps each catalog identity, dimensions and compiler fingerprint consistent",()=>{
  expect(entries.length).toBe(practicalModels.length+shelterModels.length);
  expect(new Set(entries.map(e=>e.slug)).size).toBe(entries.length);
  for(const model of practicalModels){
   const plan=compilePracticalModel(model);
   const row=entries.find(e=>e.slug===model.slug)!;
   expect(row.planFingerprint,model.slug).toBe(plan.planFingerprint);
   expect(compilePracticalModel(structuredClone(model)).planFingerprint,model.slug).toBe(plan.planFingerprint);
   expect(row.footprint.widthMm,model.slug).toBe(plan.envelope.widthMm);
   expect(row.footprint.depthMm,model.slug).toBe(plan.envelope.depthMm);
   expect(row.footprint.heightMm,model.slug).toBe(plan.envelope.heightMm);
   expect(plan.invariantViolations,model.slug).toEqual([]);
   for(const g of plan.nesting){
    const parts=plan.cutParts.filter(p=>p.materialId===g.materialId&&p.thicknessMm===g.thicknessMm);
    expect(auditLayout(parts,g.sheets),model.slug+":"+g.materialId+":"+g.thicknessMm).toEqual([]);
   }
   const files=projectFiles(plan,"sr",emptyPriceProfile);
   expect(createStoredZip(files).length,model.slug).toBeGreaterThan(22);
   expect(files.find(f=>f.name==="project.json")?.data,model.slug).toContain(plan.planFingerprint);
  }
  for(const model of shelterModels){
   const plan=compileShelterModel(model);
   const row=entries.find(e=>e.slug===model.slug)!;
   expect(row.planFingerprint,model.slug).toBe(plan.planFingerprint);
   expect(compileShelterModel(structuredClone(model)).planFingerprint,model.slug).toBe(plan.planFingerprint);
   expect(validateShelterModel(model).filter(i=>i.severity==="error"),model.slug).toEqual([]);
  }
 });
 it("reports unknown prices without pretending completeness",()=>{
  for(const entry of entries){
   const result=budgetEstimate(entry,emptyPriceProfile,emptyWorkshop);
   expect(result.lines.length,entry.slug).toBe(entry.requiredMaterials.length);
   if(entry.requiredMaterials.some(r=>r.quantity>0))expect(result.complete,entry.slug).toBe(false);
  }
 });
});

describe("independent layout checks",()=>{
 it("detects overlap, duplicate and missing identities",()=>{
  const parts=[{id:"a",quantity:2,widthMm:100,heightMm:100,shape:"rectangle" as const}];
  const sheets=packCutParts(parts,{sheetWidthMm:300,sheetHeightMm:300});
  expect(auditLayout(parts,sheets)).toEqual([]);
  const copy=structuredClone(sheets);
  copy[0].parts[1]={...copy[0].parts[0]};
  const codes=auditLayout(parts,copy).map(i=>i.code);
  expect(codes).toContain("DUPLICATE_PART");expect(codes).toContain("MISSING_PART");expect(codes).toContain("OVERLAP");
 });
});

describe("inventory regression",()=>{
 const entry=catalogEntry("tote-with-straw")!;
 const line={materialId:"osb3",labelSr:"OSB",labelEn:"OSB",quantity:1,unit:"SHEET" as const,stock:{widthMm:2500,heightMm:1250,thicknessMm:12}};
 it("consumes one stock balance for repeated lines and requires correct dimensions",()=>{
  const model={...entry,requiredMaterials:[line,line]};
  const stock={version:1 as const,tools:[],items:[{materialId:"osb3",unit:"SHEET" as const,quantity:1,offcuts:[],thicknessMm:12,stockWidthMm:1250,stockHeightMm:2500}]};
  expect(inventoryReport(model,stock).lines.map(l=>l.ownedQuantity)).toEqual([1,0]);
  expect(inventoryReport(model,{...stock,items:[{...stock.items[0],thicknessMm:9}]}).lines.map(l=>l.ownedQuantity)).toEqual([0,0]);
 });
 it("does not credit unverified offcuts or accept infinite quantities",()=>{
  const model={...entry,requiredMaterials:[line]};
  const stock={version:1 as const,tools:[],items:[{materialId:"osb3",unit:"SHEET" as const,quantity:0,offcuts:[{widthMm:1000,heightMm:1000}]}]};
  expect(inventoryReport(model,stock,{"osb3:12":[{id:"a",quantity:1,widthMm:100,heightMm:100,shape:"rectangle"}]}).lines[0].status).toBe("CHECK_MANUALLY");
  expect(parseWorkshop({...stock,items:[{...stock.items[0],quantity:Infinity}]}).items).toEqual([]);
 });
});

describe("new numerical tools",()=>{
 it("preserves Pareto tradeoffs, ties and missing data",()=>{
  expect(paretoFrontier([{id:"a",values:[1,3]},{id:"b",values:[3,1]},{id:"c",values:[4,4]},{id:"d",values:[1,3]},{id:"e",values:[null,0]}],2)).toEqual({frontier:["a","b","d"],excluded:["e"]});
 });
 it("matches analytical simple beam and static moments",()=>{
  const b=beamScenario({spanMm:1000,widthMm:50,heightMm:100,elasticModulusMpa:10000,lineLoadNmm:1})!;
  expect(b.deflectionMm).toBeCloseTo(0.3125,6);expect(b.bendingMomentNmm).toBe(125000);expect(b.supportReactionN).toBe(500);
  expect(momentScenario({weightN:200,weightArmM:.5,lateralN:40,lateralArmM:1,upliftN:20,upliftArmM:.5})).toEqual({restoringNm:100,overturningNm:50,netNm:50});
 });
 it("preserves 168-hour equilibrium with variable extra air conductance",()=>{
  const p={airInitialC:10,massInitialC:10,airCapacityJk:1500,massCapacityJk:50000,airOutsideWk:4,airMassWk:8,massOutsideWk:2};
  const h=Array.from({length:168},(_,i)=>({outsideC:10,airGainW:0,massGainW:0,additionalAirOutsideWk:i%7}));
  const result=twoNodeScenario(p,h,60)!;expect(result).toHaveLength(169);
  for(const point of result){expect(point.airC).toBeCloseTo(10,8);expect(point.massC).toBeCloseTo(10,8);}
  expect(twoNodeScenario(p,[...h.slice(1),{...h[0],additionalAirOutsideWk:-1}])).toBeNull();
 });
});

describe("core backup",()=>{
 it("validates, round trips and leaves absent categories untouched",()=>{
  const map=new Map<string,string>([["sapice:other","keep"]]);
  const storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);},removeItem:(k:string)=>{map.delete(k);}} as Storage;
  const backup={version:1,prices:{version:1,currency:"RSD",prices:{"osb3:12:SHEET":100}}};
  expect(restoreCoreBackup(storage,backup)).toBe("OK");
  expect(collectCoreBackup(storage)).toEqual(backup);
  expect(map.get("sapice:other")).toBe("keep");
  expect(parseCoreBackup({...backup,prices:{version:1,currency:"RSD",prices:{x:-1}}})).toBeNull();
 });
});
