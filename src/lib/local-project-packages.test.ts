import {describe,expect,it} from "vitest";
import {createStoredZip,crc32} from "@/lib/local-zip";
import {optimizeSheets,optimizeLinear} from "@/lib/practical/stock-optimizer";
import {packCutParts} from "@/lib/nesting";
import {parseRescueAction,emptyRescueAction,actionProgress} from "@/lib/catalog/rescue-action";
import {compilePracticalModel} from "@/lib/practical/compiler";
import {practicalModels} from "@/data/practical-models";
import {compileTemplateVariant,eligibleTemplate} from "@/lib/practical/configurator";
import {projectFiles,safeCsv} from "@/lib/practical/project-package";
import {quantityMass,envelopeScenario} from "@/lib/practical/quantity-scenarios";
import {emptyPriceProfile} from "@/lib/catalog/budget";

describe("local ZIP",()=>{
  it("writes a valid stored entry, CRC and end-of-central-directory record",()=>{
    const data=new TextEncoder().encode("123456789");
    expect(crc32(data)).toBe(0xcbf43926);
    const zip=createStoredZip([{name:"a.txt",data}]);
    const dv=new DataView(zip.buffer);
    expect(dv.getUint32(0,true)).toBe(0x04034b50);
    expect(dv.getUint32(14,true)).toBe(0xcbf43926);
    const end=zip.length-22;
    expect(dv.getUint32(end,true)).toBe(0x06054b50);
    expect(dv.getUint16(end+10,true)).toBe(1);
    expect(dv.getUint32(dv.getUint32(end+16,true),true)).toBe(0x02014b50);
    expect(createStoredZip([{name:"a.txt",data}])).toEqual(zip);
  });
  it("rejects unsafe or duplicate paths",()=>{
    expect(()=>createStoredZip([{name:"../a.txt",data:"x"}])).toThrow();
    expect(()=>createStoredZip([{name:"/a.txt",data:"x"}])).toThrow();
    expect(()=>createStoredZip([{name:"a",data:"x"},{name:"a",data:"y"}])).toThrow();
  });
});

describe("local stock optimizers",()=>{
  const parts=[{id:"a",quantity:3,widthMm:300,heightMm:400,shape:"rectangle" as const},{id:"b",quantity:2,widthMm:210,heightMm:700,shape:"rectangle" as const}];
  it("finds a layout at least as good as the baseline and respects rotation",()=>{
    const options={sheetWidthMm:1000,sheetHeightMm:900,allowRotation:false};
    const best=optimizeSheets(parts,options)!;
    expect(best.sheets.length).toBeLessThanOrEqual(packCutParts(parts,options).length);
    const packed=best.sheets.flatMap(s=>s.parts);
    expect(packed).toHaveLength(5);
    expect(packed.every(p=>!p.rotated)).toBe(true);
    expect(new Set(packed.map(p=>p.partId)).size).toBe(5);
  });
  it("accounts for every cut and trim without using a bar twice",()=>{
    const bars=optimizeLinear([{id:"a",quantity:5,lengthMm:400}],1000,3,10)!;
    expect(bars).toHaveLength(3);
    expect(bars.flatMap(b=>b.cuts)).toHaveLength(5);
    for(const bar of bars)expect(bar.remainingMm+bar.cuts.reduce((n,c)=>n+c.lengthMm+3,0)).toBe(980);
    expect(optimizeLinear([{id:"a",quantity:1,lengthMm:990}],1000,3,10)).toBeNull();
  });
});

describe("rescue action",()=>{
  it("rejects counts inconsistent with the target and retains plan identity",()=>{
    const item={id:"b1",slug:"example",fingerprint:"abc",target:10,built:4,installed:2};
    const action=parseRescueAction({...emptyRescueAction,builds:[item]})!;
    expect(actionProgress(action)).toMatchObject({target:10,built:4,installed:2});
    expect(parseRescueAction({...action,builds:[{...item,installed:5}]})).toBeNull();
    expect(parseRescueAction({...action,builds:[item,item]})).toBeNull();
  });
});
describe("practical project packages",()=>{
  it("contains traceable documents and blocks cutting exports on geometry diagnostics",()=>{
    const plan=compilePracticalModel(practicalModels[0]);
    const files=projectFiles(plan,"en",emptyPriceProfile);
    expect(files.find(f=>f.name==="project.json")?.data).toContain(plan.planFingerprint);
    expect(files.some(f=>f.name==="guide.html")).toBe(true);
    expect(files.some(f=>f.name==="cost-estimate.csv")).toBe(true);
    const blocked=projectFiles({...plan,invariantViolations:["test"]},"en",emptyPriceProfile);
    expect(blocked.some(f=>f.name.startsWith("parts/")||f.name==="cut-list.csv")).toBe(false);
    expect(safeCsv([["=1+1"]])).toContain("'=1+1");
  });
  it("does not accept an unknown insulation or a reduction below the reference resistance",()=>{
    const model=practicalModels.find(eligibleTemplate)!;
    if(model.params.family!=="PANEL_BOX")throw Error("expected panel box");
    expect(compileTemplateVariant(model,{...model.params.outer,insulationMaterialId:"unknown"}).ok).toBe(false);
    expect(compileTemplateVariant(model,{...model.params.outer,insulationThicknessMm:1}).ok).toBe(false);
  });
});

describe("local quantity and envelope sensitivity",()=>{
  it("distinguishes missing density from measured zero mass",()=>{
    const report=quantityMass([{materialId:"a",volumeM3:0.02},{materialId:"b",volumeM3:0.01}],{a:500});
    expect(report.knownKg).toBe(10);
    expect(report.unknown).toBe(1);
    expect(report.lines[1].kg).toBeNull();
  });
  it("does not conflate exterior solar absorption with transmission",()=>{
    const result=envelopeScenario({areaM2:3,uWm2K:1,bridgeLengthM:4,psiWmK:0.25,pointWk:0.5,deltaC:10,irradianceWm2:500,sunlitM2:2,absorptivity:0.5});
    expect(result).toEqual({planeWk:3,bridgeWk:1.5,totalWk:4.5,transmissionW:45,absorbedSolarW:500});
    expect(envelopeScenario({areaM2:3,uWm2K:1,bridgeLengthM:4,psiWmK:0.25,pointWk:0.5,deltaC:10,irradianceWm2:500,sunlitM2:4,absorptivity:0.5})).toBeNull();
  });
});
