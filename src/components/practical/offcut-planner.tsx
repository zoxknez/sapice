"use client";
import {useMemo,useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import type {CompiledPracticalModel} from "@/lib/practical/compiler";
import {planOffcutGroup,type TypedOffcut} from "@/lib/catalog/offcut-planner";
import {cuttingDiagnostics} from "@/lib/practical/cutting-diagnostics";
import {downloadCutCsv} from "./cut-order";

export function OffcutPlanner({compiled,locale}:{compiled:CompiledPracticalModel;locale:AppLocale}){
  const sr=locale==="sr";
  const groups=compiled.nesting;
  const [index,setIndex]=useState(0),[width,setWidth]=useState(""),[height,setHeight]=useState("");
  const [offcuts,setOffcuts]=useState<TypedOffcut[]>([]),[kerf,setKerf]=useState(3),[margin,setMargin]=useState(10);
  const group=groups[index];
  const selected=useMemo(()=>group?{...group,parts:compiled.cutParts.filter(p=>p.materialId===group.materialId&&p.thicknessMm===group.thicknessMm)}:null,[group,compiled.cutParts]);
  const plan=useMemo(()=>selected?planOffcutGroup(selected,offcuts,kerf,margin):null,[selected,offcuts,kerf,margin]);
  const blocked=useMemo(()=>cuttingDiagnostics(compiled).length>0,[compiled]);
  if(!group)return null;
  return <details className="budget-panel">
    <summary>{sr?"Kombinovanje ostataka i novih ploča":"Combine offcuts and new sheets"}</summary>
    <p>{sr?"Unesite samo pregledane pravougaone ostatke iste vrste i debljine. Svaki se koristi najviše jednom. Izračun je informativan, ne proverava smer vlakana, oštećenja, spojeve ili kvalitet materijala.":"Enter inspected rectangular offcuts of the same material and thickness. Each is used at most once. Planning only; grain, damage, joints and quality are not checked."}</p>
    <label><span>{sr?"Materijal i debljina":"Material and thickness"}</span><select value={index} onChange={e=>setIndex(Number(e.target.value))}>{groups.map((g,i)=><option key={g.materialId+":"+g.thicknessMm} value={i}>{g.materialId} · {g.thicknessMm} mm</option>)}</select></label>
    <label><span>{sr?"Rez (mm)":"Kerf (mm)"}</span><input type="number" min={0} max={20} step="0.1" value={kerf} onChange={e=>setKerf(Number(e.target.value))}/></label>
    <label><span>{sr?"Obrezivanje sa svake ivice (mm)":"Trim per edge (mm)"}</span><input type="number" min={0} max={50} step="1" value={margin} onChange={e=>setMargin(Number(e.target.value))}/></label>
    <label><span>{sr?"Širina ostatka (mm)":"Offcut width (mm)"}</span><input type="number" min={1} max={10000} value={width} onChange={e=>setWidth(e.target.value)}/></label>
    <label><span>{sr?"Dužina ostatka (mm)":"Offcut length (mm)"}</span><input type="number" min={1} max={10000} value={height} onChange={e=>setHeight(e.target.value)}/></label>
    <button type="button" disabled={![Number(width),Number(height)].every(n=>Number.isInteger(n)&&n>0&&n<=10000)||offcuts.length>=300} onClick={()=>{setOffcuts(old=>[...old,{id:crypto.randomUUID(),materialId:group.materialId,thicknessMm:group.thicknessMm,widthMm:Number(width),heightMm:Number(height)}]);setWidth("");setHeight("");}}>{sr?"Dodaj ostatak":"Add offcut"}</button>
    <ul>{offcuts.filter(o=>o.materialId===group.materialId&&o.thicknessMm===group.thicknessMm).map(o=><li key={o.id}>{o.widthMm} × {o.heightMm} mm <button type="button" onClick={()=>setOffcuts(old=>old.filter(x=>x.id!==o.id))}>{sr?"Ukloni":"Remove"}</button></li>)}</ul>
    {blocked?<p role="status">{sr?"Plan ima geometrijske probleme. Izvoz je blokiran.":"Plan has geometry issues. Export is blocked."}</p>:plan?<div role="status">
      <p>{sr?"Nove ploče bez ostataka":"New sheets without offcuts"}: {plan.baselineSheets} · {sr?"Sa ostacima":"With offcuts"}: {plan.sheets.length} · {sr?"Iskorišćeni ostaci":"Used offcuts"}: {plan.usedOffcuts}</p>
      <p>{sr?"Ušteda novih ploča":"New sheets saved"}: {plan.baselineSheets-plan.sheets.length}</p>
      <ul>{plan.fit.placements.map(p=><li key={p.part.partId}>{p.part.partId} → {p.stockId.slice(0,8)} · x {p.part.x}, y {p.part.y} mm · {p.part.widthMm} × {p.part.heightMm} mm {p.part.rotated?"↻":""}</li>)}</ul>
      <button type="button" onClick={()=>downloadCutCsv(compiled.planFingerprint+"-offcuts.csv",[
        ["fingerprint","material","thickness_mm","stock_id","part_id","x_mm","y_mm","width_mm","height_mm","rotated"],
        ...plan.fit.placements.map(p=>[compiled.planFingerprint,group.materialId,group.thicknessMm,p.stockId,p.part.partId,p.part.x,p.part.y,p.part.widthMm,p.part.heightMm,String(p.part.rotated)]),
        ...plan.sheets.flatMap(sheet=>sheet.parts.map(p=>[compiled.planFingerprint,group.materialId,group.thicknessMm,"new-"+sheet.index,p.partId,p.x,p.y,p.widthMm,p.heightMm,String(p.rotated)]))
      ])}>{sr?"Izvezi raspored (CSV)":"Export layout (CSV)"}</button>
    </div>:<p role="status">{sr?"Nema validnog rasporeda za zadate mere i rez.":"No valid layout for the given dimensions and kerf."}</p>}
    <p>{sr?"Ovo je heuristički raspored, ne globalni optimum. Ostatke unosite za jedan plan; ne oduzimaju se automatski iz budžeta.":"This is a heuristic layout, not a global optimum. Offcuts are entered for one plan and not automatically deducted from the budget."}</p>
  </details>;
}
