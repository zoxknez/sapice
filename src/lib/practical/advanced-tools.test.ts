import {describe, expect, it} from "vitest";
import {practicalModels, getPracticalModel} from "@/data/practical-models";
import {compilePracticalModel} from "@/lib/practical/compiler";
import {auditCutParts, type AuditPart} from "@/lib/practical/geometry-audit";
import {compileTemplateVariant, eligibleTemplate, variantBounds} from "@/lib/practical/configurator";
import {partSvg} from "@/lib/practical/part-export";
import {summarizePower, powerUrl} from "@/lib/practical/climate";
import {appliedLoads, thermalScenario} from "@/lib/practical/scenarios";

const panel: AuditPart = {id:"test",widthMm:600,heightMm:500,thicknessMm:12,quantity:1,shape:"trapezoid",trapezoidRearHeightMm:400};
const hole = {type:"roundedRectangle" as const,xMm:100,yMm:120,widthMm:150,heightMm:180,radiusMm:30};

describe("geometry audit and SVG",()=>{
  it("accepts in-panel holes and rejects overlapping or out-of-panel ones",()=>{
    expect(auditCutParts([{...panel,cutouts:[hole]}])).toEqual([]);
    expect(auditCutParts([{...panel,cutouts:[hole,{...hole,xMm:150}]}]).map(x=>x.code)).toContain("OPENINGS_OVERLAP");
    expect(auditCutParts([{...panel,cutouts:[{...hole,xMm:550}]}]).map(x=>x.code)).toContain("OUTSIDE_PANEL");
    expect(auditCutParts([{...panel,cutouts:[{...hole,xMm:450,yMm:5}]}]).map(x=>x.code)).toContain("OUTSIDE_PANEL");
    expect(auditCutParts([{...panel,widthMm:NaN}]).map(x=>x.code)).toContain("INVALID_DIMENSIONS");
    expect(partSvg({...panel,cutouts:[hole]})).toContain('width="610mm"');
    expect(partSvg({...panel,cutouts:[{...hole,xMm:550}]})).toBeNull();
  });
  it("aligns front openings across the shell, insulation and lining",()=>{
    for(const model of practicalModels.filter(eligibleTemplate)){
      if(model.params.family!=="PANEL_BOX")continue;
      const raw=compilePracticalModel(model).designParts;
      const outer=raw.find(x=>x.id==="shell-front")!.cutouts![0];
      const insulation=raw.find(x=>x.id==="ins-front")!.cutouts![0];
      const lining=raw.find(x=>x.id==="lin-front")!.cutouts![0];
      expect(insulation.xMm+model.params.shell.thicknessMm,model.slug).toBe(outer.xMm);
      expect(lining.xMm+model.params.shell.thicknessMm+model.params.insulation!.thicknessMm,model.slug).toBe(outer.xMm);
      expect(insulation.yMm,model.slug).toBe(outer.yMm);
      expect(lining.yMm,model.slug).toBe(outer.yMm);
    }
  });
});

describe("bounded variants",()=>{
  it("rejects reduced dimensions, invalid numbers and insufficient slope",()=>{
    const model=getPracticalModel("osb-economy-cat")!;
    if(model.params.family!=="PANEL_BOX")throw new Error("expected panel");
    const outer=model.params.outer;
    expect(variantBounds(outer.widthMm).min).toBe(outer.widthMm);
    expect(compileTemplateVariant(model,{...outer,widthMm:outer.widthMm-1}).ok).toBe(false);
    expect(compileTemplateVariant(model,{...outer,widthMm:Infinity}).ok).toBe(false);
    expect(compileTemplateVariant(model,{...outer,depthMm:outer.depthMm+1}).ok).toBe(false);
  });
  it("generates deterministic non-canonical drafts from an eligible template",()=>{
    const model=getPracticalModel("osb-economy-cat")!;
    if(model.params.family!=="PANEL_BOX")throw new Error("expected panel");
    const result=compileTemplateVariant(model,model.params.outer);
    const again=compileTemplateVariant(model,model.params.outer);
    expect(result.ok).toBe(true);
    if(!result.ok||!again.ok)throw new Error("expected draft");
    expect(result.plan.planFingerprint).toBe(again.plan.planFingerprint);
    expect(result.plan.model.slug).not.toBe(model.slug);
    expect(result.plan.model.validationState).toBe("DATA_VALIDATED");
  });
});

describe("climate and applied scenarios",()=>{
  it("excludes missing-data sentinels and retains counts",()=>{
    const result=summarizePower({properties:{parameter:{T2M_MIN:{"20250101":-5,"20250102":-999,"20250103":1},RH2M:{"20250101":80}}}});
    expect(result?.find(x=>x.key==="T2M_MIN")).toMatchObject({min:-5,max:1,mean:-2,valid:2,expected:365});
    expect(summarizePower({})).toBeNull();
    expect(powerUrl(100,0,2025)).toBeNull();
    expect(powerUrl(45,20,2025)).toContain("power.larc.nasa.gov");
  });
  it("converts independently specified pressures and areas to forces",()=>{
    expect(appliedLoads(2,1,1.5,0.8,0.5)).toEqual({roofPlanM2:2,snowForceKn:1.6,windForceKn:0.75});
    expect(appliedLoads(2,1,1.5,-1,0.5)).toBeNull();
  });
  it("converges toward equilibrium without overshoot at constant inputs",()=>{
    const hours=Array.from({length:24},()=>({outsideC:10,netGainW:20}));
    const curve=thermalScenario(0,10,36000,hours)!;
    expect(curve).toHaveLength(25);
    expect(curve[1]).toBeCloseTo(12*(1-Math.exp(-1)));
    expect(curve[24]).toBeCloseTo(12);
    expect(curve.every((t,i)=>i===0||t>=curve[i-1]&&t<=12)).toBe(true);
    expect(thermalScenario(0,0,36000,hours)).toBeNull();
    expect(thermalScenario(0,10,36000,hours.slice(1))).toBeNull();
  });
});
