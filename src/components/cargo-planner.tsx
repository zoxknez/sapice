"use client";
import {useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import {cargoScenario} from "@/lib/catalog/cargo";
import {downloadCutCsv} from "@/components/practical/cut-order";
const fields=[
 ["cw","Unutrašnja širina tereta","Cargo interior width"],["cd","Unutrašnja dužina tereta","Cargo interior length"],["ch","Unutrašnja visina tereta","Cargo interior height"],
 ["ow","Širina otvora","Loading opening width"],["oh","Visina otvora","Loading opening height"],
 ["iw","Stvarna ukupna širina skloništa","Actual overall shelter width"],["id","Stvarna ukupna dubina skloništa","Actual overall shelter depth"],["ih","Stvarna ukupna visina skloništa","Actual overall shelter height"],["gap","Rezerva između delova i ivica","Clearance between items and edges"]
] as const;
export function CargoPlanner({locale}:{locale:AppLocale}){
 const sr=locale==="sr";
 const [values,setValues]=useState<Record<string,string>>({gap:"20",count:"10"});
 const [rotate,setRotate]=useState(false);
 const n=(key:string)=>values[key]?.trim()?Number(values[key]):NaN;
 const optional=(key:string)=>values[key]?.trim()?Number(values[key]):null;
 const result=cargoScenario({cargo:{widthMm:n("cw"),depthMm:n("cd"),heightMm:n("ch")},opening:{widthMm:n("ow"),heightMm:n("oh")},item:{widthMm:n("iw"),depthMm:n("id"),heightMm:n("ih")},count:n("count"),gapMm:n("gap"),allowRotation:rotate,itemMassKg:optional("mass"),availablePayloadKg:optional("payload")});
 const field=(key:string,label:string,step:string="any")=><label key={key}><span>{label}</span><input type="number" min={0} step={step} value={values[key]??""} onChange={e=>setValues(old=>({...old,[key]:e.target.value}))}/></label>;
 const scale=result?Math.min(330/n("cw"),220/n("cd")):1;
 return <section className="section-inline" id="cargo-planner"><h2>{sr?"Planer transporta skloništa":"Shelter transport planner"}</h2>
  <details className="budget-panel"><summary>{sr?"Izračunaj geometrijski raspored i broj tura":"Calculate geometric layout and trip count"}</summary>
  <p>{sr?"Unesite izmerene ukupne mere gotovog skloništa, uključujući prepuste, noge i okove, i slobodne mere teretnog prostora i otvora. Jedan sloj, bez slaganja. Rotaciju dozvolite samo ako je stvarno izvodljiva.":"Enter measured overall dimensions of the finished shelter including overhangs, legs and hardware, and clear cargo space and opening dimensions. Single layer, no stacking. Permit rotation only if actually feasible."}</p>
  {fields.map(([key,ss,ee])=>field(key,(sr?ss:ee)+" (mm)"))}
  {field("count",sr?"Broj identičnih skloništa":"Number of identical shelters","1")}
  {field("mass",sr?"Izmerena masa jednog skloništa (kg), opciono":"Measured mass per shelter (kg), optional")}
  {field("payload",sr?"Preostala dozvoljena nosivost tereta (kg), opciono":"Remaining permitted payload (kg), optional")}
  <label><input type="checkbox" checked={rotate} onChange={e=>setRotate(e.target.checked)}/>{sr?"Dozvoli rotaciju za 90°":"Allow 90° rotation"}</label>
  {result?<div role="status">
   <p>{sr?"Geometrijski kapacitet":"Geometric capacity"}: {result.geometryCapacity} · {sr?"Prema unetoj masi":"By entered mass"}: {result.weightCapacity??"—"} · {sr?"Po turi":"Per trip"}: {result.perTrip} · {sr?"Ture":"Trips"}: {result.trips??"—"}</p>
   {!result.weightKnown&&<p>{sr?"Masa nije kompletno uneta; broj tura je samo geometrijski.":"Mass inputs incomplete; trip count is geometric only."}</p>}
   <svg viewBox="0 0 350 240" width="100%" role="img" aria-label={sr?"Plan teretnog prostora odozgo":"Top view of cargo space"}><rect x={10} y={10} width={n("cw")*scale} height={n("cd")*scale} fill="none" stroke="currentColor"/>{result.placements.map((p,i)=><rect key={i} x={10+p.xMm*scale} y={10+p.yMm*scale} width={p.widthMm*scale} height={p.depthMm*scale} fill="#8db8a8" stroke="#467f6c" strokeWidth=".5"/>)}</svg>
   <button type="button" disabled={!result.perTrip} onClick={()=>downloadCutCsv("sapice-cargo-layout.csv",[["item","x_mm","y_mm","width_mm","depth_mm","rotated","mass_checked"],...result.placements.map((p,i)=>[i+1,p.xMm,p.yMm,p.widthMm,p.depthMm,String(p.rotated),String(result.weightKnown)])])}>{sr?"Izvezi raspored jedne ture":"Export one trip layout"}</button>
  </div>:<p role="status">{sr?"Unesite sve obavezne validne mere.":"Enter all required valid dimensions."}</p>}
  <p>{sr?"Raspored je jednostavna mreža jedne orijentacije, ne globalni optimum. Ne proverava prolaz kroz vozilo, osovinska opterećenja, učvršćivanje, težište, vožnju ili bezbedno rukovanje. Konačnu odluku donosite prema vozilu, stvarnom teretu i propisima.":"Uniform grid in one orientation, not a global optimum. Does not verify manoeuvring, axle loads, securing, centre of gravity, driving or safe handling. Verify the actual vehicle, cargo and applicable rules."}</p>
  </details></section>;
}
