import {describe,expect,it} from "vitest";
import {cargoScenario,type CargoInput} from "@/lib/catalog/cargo";
import {asciiReport,textPdf} from "@/lib/text-pdf";
import {validArchiveIdentity} from "@/lib/local-archive-vault";
import {compilePracticalModel} from "@/lib/practical/compiler";
import {practicalModels} from "@/data/practical-models";
import {projectFiles,projectReport} from "@/lib/practical/project-package";
import {emptyPriceProfile} from "@/lib/catalog/budget";

describe("cargo screening",()=>{
 const input:CargoInput={cargo:{widthMm:2000,depthMm:3000,heightMm:1500},opening:{widthMm:1800,heightMm:1400},item:{widthMm:900,depthMm:900,heightMm:800},count:10,gapMm:20,allowRotation:false,itemMassKg:20,availablePayloadKg:100};
 it("respects geometric capacity, payload and gap",()=>{
  const result=cargoScenario(input)!;
  expect(result).toMatchObject({geometryCapacity:6,weightCapacity:5,perTrip:5,trips:2,weightKnown:true});
  for(const p of result.placements){expect(p.xMm).toBeGreaterThanOrEqual(20);expect(p.xMm+p.widthMm).toBeLessThanOrEqual(1980);expect(p.yMm+p.depthMm).toBeLessThanOrEqual(2980);}
  expect(cargoScenario({...input,opening:{widthMm:500,heightMm:1400}})?.perTrip).toBe(0);
  expect(cargoScenario({...input,availablePayloadKg:null})?.weightKnown).toBe(false);
 });
 it("allows a rotated uniform grid only when selected",()=>{
  const p={...input,item:{widthMm:1800,depthMm:800,heightMm:800},opening:{widthMm:1000,heightMm:1000}};
  expect(cargoScenario(p)?.perTrip).toBe(0);
  expect(cargoScenario({...p,allowRotation:true})?.perTrip).toBeGreaterThan(0);
  expect(cargoScenario({...p,count:Infinity})).toBeNull();
  expect(cargoScenario({...p,itemMassKg:0})).toBeNull();
 });
});
describe("local text PDF",()=>{
 it("transliterates and escapes literal syntax",()=>{
  expect(asciiReport("Čačak, Šapice, đak")).toBe("Cacak, Sapice, djak");
  const pdf=new TextDecoder().decode(textPdf("Šapice",["A (B) \\ C",...Array.from({length:60},(_,i)=>"Line "+i)]));
  expect(pdf).toMatch(/^%PDF-1\.4/);
  expect(pdf).toContain("/Count 2");
  expect(pdf).toContain("(A \\(B\\) \\\\ C)");
  const offset=Number(pdf.match(/startxref\n(\d+)/)?.[1]);
  expect(pdf.slice(offset,offset+4)).toBe("xref");
  const entries=pdf.slice(offset).split("\n").slice(3).filter(s=>/^\d{10} 00000 n/.test(s));
  entries.forEach((s,i)=>expect(pdf.slice(Number(s.slice(0,10))).startsWith((i+1)+" 0 obj")).toBe(true));
 });
 it("includes PDF in practical packages with identity",()=>{
  const plan=compilePracticalModel(practicalModels[0]);
  const pdf=new TextDecoder().decode(projectReport(plan,"en"));
  expect(pdf).toContain(plan.planFingerprint);
  expect(projectFiles(plan,"sr",emptyPriceProfile).some(f=>f.name==="guide-summary.pdf")).toBe(true);
 });
});
describe("archive identity",()=>{
 it("rejects paths and unsupported filenames",()=>{
  expect(validArchiveIdentity("model-a-sr","sapice-model-a.zip")).toBe(true);
  expect(validArchiveIdentity("../model","sapice-model-a.zip")).toBe(false);
  expect(validArchiveIdentity("model","../file.zip")).toBe(false);
  expect(validArchiveIdentity("model","file.html")).toBe(false);
 });
});
