import {Mesh} from "three";
import {describe,expect,it} from "vitest";
import {twoNodeScenario,type ThermalNodeInputs} from "@/lib/practical/two-node-thermal";
import {planOffcutGroup,type StockGroup} from "@/lib/catalog/offcut-planner";
import {compilePracticalModel} from "@/lib/practical/compiler";
import {practicalModels} from "@/data/practical-models";
import {panelAssembly} from "@/lib/practical/panel-assembly";
import {assemblyGroup,completeView,disposeGroup,updateAssemblyView} from "@/lib/practical/assembly-scene";

describe("two-node thermal scenarios",()=>{
  const base:ThermalNodeInputs={airInitialC:10,massInitialC:10,airCapacityJk:1500,massCapacityJk:50000,airOutsideWk:4,airMassWk:8,massOutsideWk:2};
  const hours=Array.from({length:24},()=>({outsideC:10,airGainW:0,massGainW:0}));
  it("preserves constant equilibrium",()=>{
    const result=twoNodeScenario(base,hours)!;
    expect(result).toHaveLength(25);
    for(const p of result){expect(p.airC).toBeCloseTo(10,8);expect(p.massC).toBeCloseTo(10,8);}
  });
  it("cools toward outside without overshoot and resolves differing thermal inertia",()=>{
    const result=twoNodeScenario({...base,airInitialC:20,massInitialC:20},hours)!;
    expect(result[1].airC).toBeLessThan(result[1].massC);
    expect(result.every(p=>p.airC>=10-1e-8&&p.massC>=10-1e-8&&p.airC<=20+1e-8&&p.massC<=20+1e-8)).toBe(true);
    expect(result[24].airC).toBeCloseTo(10,2);
  });
  it("rejects invalid capacitance, missing hours and disconnected mass",()=>{
    expect(twoNodeScenario({...base,airCapacityJk:0},hours)).toBeNull();
    expect(twoNodeScenario({...base,airMassWk:0},hours)).toBeNull();
    expect(twoNodeScenario(base,hours.slice(1))).toBeNull();
  });
});

describe("offcut planning",()=>{
  const group:StockGroup={materialId:"osb3",thicknessMm:12,stockWidthMm:1000,stockHeightMm:600,parts:[{id:"a",quantity:2,widthMm:400,heightMm:400,shape:"rectangle"}]};
  it("does not substitute thickness or count the same offcut twice",()=>{
    const plan=planOffcutGroup(group,[{id:"wrong",materialId:"osb3",thicknessMm:9,widthMm:900,heightMm:500},{id:"right",materialId:"osb3",thicknessMm:12,widthMm:450,heightMm:450}])!;
    expect(plan.fit.placements).toHaveLength(1);
    expect(plan.fit.placements[0].stockId).toBe("right");
    expect(plan.fit.placements[0].part.x).toBeGreaterThanOrEqual(10);
    expect(plan.sheets.flatMap(s=>s.parts).map(p=>p.partId)).toEqual(plan.fit.unplacedPartIds);
  });
  it("saves sheets with sufficient matching material",()=>{
    const plan=planOffcutGroup(group,[{id:"right",materialId:"osb3",thicknessMm:12,widthMm:950,heightMm:500}])!;
    expect(plan.fit.allPlaced).toBe(true);
    expect(plan.sheets).toHaveLength(0);
    expect(plan.baselineSheets).toBe(1);
  });
  it("rejects empty requested groups rather than reporting a successful empty layout",()=>{
    expect(planOffcutGroup({...group,parts:[]},[])).toBeNull();
  });
  it("rejects duplicate stock ids",()=>{
    const offcut={id:"same",materialId:"osb3",thicknessMm:12,widthMm:450,heightMm:450};
    expect(planOffcutGroup(group,[offcut,offcut])).toBeNull();
  });
});

describe("layered assembly",()=>{
  it("uses compiler parts with unique instance names and finite metric transforms",()=>{
    const candidates=practicalModels.map(model=>compilePracticalModel(model)).map(plan=>({plan,pieces:panelAssembly(plan)})).filter(item=>item.pieces!==null);
    expect(candidates.length).toBeGreaterThan(0);
    for(const {plan,pieces} of candidates){
      if(!pieces)continue;
      expect(new Set(pieces.map(p=>p.id)).size).toBe(pieces.length);
      expect(pieces.every(p=>plan.designParts.includes(p.part)&&[...p.position,...p.rotation].every(Number.isFinite))).toBe(true);
      const scene=assemblyGroup(pieces,completeView);
      expect(scene.children).toHaveLength(pieces.length);
      disposeGroup(scene);
    }
  });
});

describe("reused assembly preview geometry",()=>{
 it("preserves mesh identities and resets transforms without changing export groups",()=>{
  const pieces=practicalModels.map(model=>compilePracticalModel(model)).map(panelAssembly).find(p=>p&&p.length>1);
  if(!pieces)throw Error("Missing panel assembly");
  const group=assemblyGroup(pieces,completeView);
  try{
   const original=group.children.map(child=>({mesh:child,geometry:(child as Mesh).geometry,position:child.position.toArray()}));
   const selected=pieces[0].id;
   updateAssemblyView(group,pieces,{...completeView,exploded:.1},new Set([selected]));
   expect(group.children.filter(child=>child.visible).map(child=>child.name)).toEqual([selected]);
   updateAssemblyView(group,pieces,completeView,new Set(pieces.map(p=>p.id)));
   for(const [i,child] of group.children.entries()){
    expect(child).toBe(original[i].mesh);
    expect((child as Mesh).geometry).toBe(original[i].geometry);
    expect(child.visible).toBe(true);
    expect(child.position.toArray()).toEqual(original[i].position);
   }
   const fresh=assemblyGroup(pieces,completeView);
   try{expect(fresh.children.map(child=>child.position.toArray())).toEqual(original.map(x=>x.position));}
   finally{disposeGroup(fresh);}
  }finally{disposeGroup(group);}
 });
});
