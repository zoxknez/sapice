import {describe,expect,it} from "vitest";
import {appliedLoads,thermalScenario} from "@/lib/practical/scenarios";
import {twoNodeScenario} from "@/lib/practical/two-node-thermal";
import {beamScenario} from "@/lib/practical/static-scenarios";
import {parseHourlySeries} from "@/lib/practical/hourly-series";
import {optimizeBasket} from "@/lib/catalog/procurement";

const hours=(outsideC:number,netGainW:number)=>Array.from({length:24},()=>({outsideC,netGainW}));
describe("numerical boundary regressions",()=>{
 it("rejects overflowing derived forces",()=>{
  expect(appliedLoads(2,3,4,2,1)).toEqual({roofPlanM2:6,snowForceKn:12,windForceKn:4});
  expect(appliedLoads(1e308,1e308,4,1,1)).toBeNull();
  expect(appliedLoads(1,1,1e308,1,1e308)).toBeNull();
 });
 it("preserves the analytic thermal solution near zero conductance",()=>{
  expect(thermalScenario(10,2,10000,hours(10,0))?.[24]).toBeCloseTo(10,10);
  expect(thermalScenario(0,1e-30,3600,hours(0,1))?.[24]).toBeCloseTo(24,10);
  expect(thermalScenario(20,10,100000,hours(0,100))?.[1]).toBeCloseTo(10+10*Math.exp(-.36),10);
  expect(thermalScenario(0,1,1,hours(0,-10000))).toBeNull();
  expect(thermalScenario(0,1e6,1000,hours(0,0))).toBeNull();
  expect(thermalScenario(0,1,.5,hours(0,0))).toBeNull();
 });
 it("preserves two-node equilibrium under stiff coupling",()=>{
  const input={airInitialC:10,massInitialC:10,airCapacityJk:1,massCapacityJk:1,airOutsideWk:1e-9,airMassWk:1e5,massOutsideWk:0};
  const series=Array.from({length:168},()=>({outsideC:10,airGainW:0,massGainW:0}));
  for(const step of [30,60] as const){
   const curve=twoNodeScenario(input,series,step)!;
   expect(curve).toHaveLength(169);
   for(const point of curve){
    expect(point.airC).toBeCloseTo(10,5);
    expect(point.massC).toBeCloseTo(10,5);
   }
  }
  expect(twoNodeScenario({...input,airMassWk:0},series)).toBeNull();
 });
 it("requires bounded decimal hourly inputs",()=>{
  expect(parseHourlySeries("1 -2.5 .3 1e2",4)).toEqual([1,-2.5,.3,100]);
  for(const raw of ["","0x10","0b1","NaN","Infinity","1e999","1 2"," ".repeat(8193)])expect(parseHourlySeries(raw,1)).toBeNull();
  expect(parseHourlySeries("1",169)).toBeNull();
 });
 it("does not hide affordable offers behind overflowing alternatives",()=>{
  const requirements=[{id:"x",quantity:1e6}],suppliers=[{id:"A",delivery:0},{id:"B",delivery:1}];
  const quotes=[{requirementId:"x",supplierId:"A",packQuantity:.001,packPrice:1e9},{requirementId:"x",supplierId:"B",packQuantity:1e6,packPrice:5}];
  expect(optimizeBasket(requirements,suppliers,quotes)).toMatchObject({status:"COMPLETE",total:6,supplierIds:["B"]});
  expect(optimizeBasket(requirements,suppliers,quotes.slice(0,1))).toEqual({status:"INVALID"});
  expect(optimizeBasket([{id:"x",quantity:1e-9}],suppliers,quotes)).toEqual({status:"INVALID"});
  expect(optimizeBasket(requirements,suppliers,[{...quotes[1],packQuantity:1e-9}])).toEqual({status:"INVALID"});
  expect(optimizeBasket([{id:"x",quantity:.3}],suppliers,[{...quotes[1],packQuantity:.1,packPrice:0}])).toMatchObject({status:"COMPLETE",purchases:[{packs:3}]});
 });
 it("rejects underflowed section properties",()=>{
  const input={spanMm:1000,widthMm:10,heightMm:10,elasticModulusMpa:10000,lineLoadNmm:0};
  expect(beamScenario(input)?.deflectionMm).toBe(0);
  expect(beamScenario({...input,widthMm:1e-300,heightMm:1e-300,lineLoadNmm:1})).toBeNull();
 });
});
