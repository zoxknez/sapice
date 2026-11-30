"use client";
import {useMemo,useState} from "react";
import type {CompiledPracticalModel} from "@/lib/practical/compiler";
import type {AppLocale} from "@/i18n/routing";
import {optimizeSheets,optimizeLinear} from "@/lib/practical/stock-optimizer";
import {cuttingDiagnostics} from "@/lib/practical/cutting-diagnostics";
import {downloadCutCsv} from "./cut-order";
export function StockOptimizer({compiled,locale}:{compiled:CompiledPracticalModel;locale:AppLocale}){
  const sr=locale==="sr";
  const [index,setIndex]=useState(0),[rotate,setRotate]=useState(false);
  const [w,setW]=useState(""),[h,setH]=useState(""),[kerf,setKerf]=useState(3),[trim,setTrim]=useState(10),[length,setLength]=useState(3000);
  const group=compiled.nesting[index];
  const blocked=useMemo(()=>cuttingDiagnostics(compiled).length>0,[compiled]);
  const sheets=useMemo(()=>group&&!blocked?optimizeSheets(compiled.cutParts.filter(p=>p.materialId===group.materialId&&p.thicknessMm===group.thicknessMm),{sheetWidthMm:w?Number(w):group.stockWidthMm,sheetHeightMm:h?Number(h):group.stockHeightMm,kerfMm:kerf,marginMm:trim,allowRotation:rotate}):null,[group,compiled.cutParts,w,h,kerf,trim,rotate,blocked]);
  const bars=useMemo(()=>{
    const groups=new Map<string,CompiledPracticalModel["linearParts"]>();
    for(const p of compiled.linearParts){const k=p.materialId+":"+p.profileMm.join("x");groups.set(k,[...(groups.get(k)??[]),p]);}
    return [...groups].map(([key,parts])=>({key,bars:blocked?null:optimizeLinear(parts,length,kerf,trim)}));
  },[compiled.linearParts,length,kerf,trim,blocked]);
  return <details className="budget-panel"><summary>{sr?"Napredni raspored ploča i letvi":"Advanced sheet and timber layout"}</summary>
    <p>{sr?"Pet redosleda pakovanja pravougaonih omotača, najbolji broj ploča među njima. Rotaciju uključite samo ako smer vlakana i proizvod to dozvoljavaju. Nije globalni optimum ili CNC program.":"Five packing orders for rectangular envelopes, selecting the fewest sheets found. Enable rotation only if grain and product allow it. Not a global optimum or CNC program."}</p>
    <label><span>{sr?"Rez (mm)":"Kerf (mm)"}</span><input type="number" min={0} max={50} step="0.1" value={kerf} onChange={e=>setKerf(Number(e.target.value))}/></label>
    <label><span>{sr?"Obrezivanje ivice (mm)":"Edge trim (mm)"}</span><input type="number" min={0} max={50} value={trim} onChange={e=>setTrim(Number(e.target.value))}/></label>
    {group&&<>
      <label><span>{sr?"Grupa ploča":"Sheet group"}</span><select value={index} onChange={e=>{setIndex(Number(e.target.value));setW("");setH("");}}>{compiled.nesting.map((g,i)=><option key={g.materialId+":"+g.thicknessMm} value={i}>{g.materialId} · {g.thicknessMm} mm</option>)}</select></label>
      <label><span>{sr?"Širina ploče (mm)":"Sheet width (mm)"}</span><input type="number" min={1} max={10000} placeholder={String(group.stockWidthMm)} value={w} onChange={e=>setW(e.target.value)}/></label>
      <label><span>{sr?"Dužina ploče (mm)":"Sheet length (mm)"}</span><input type="number" min={1} max={10000} placeholder={String(group.stockHeightMm)} value={h} onChange={e=>setH(e.target.value)}/></label>
      <label><input type="checkbox" checked={rotate} onChange={e=>setRotate(e.target.checked)}/>{sr?"Dozvoli rotaciju":"Allow rotation"}</label>
      {sheets?<><p role="status">{sr?"Broj ploča":"Sheets"}: {sheets.sheets.length} · {sheets.order}</p>
      <button type="button" onClick={()=>downloadCutCsv(compiled.planFingerprint+"-optimized-sheets.csv",[["fingerprint","material","thickness_mm","stock_width_mm","stock_height_mm","sheet","part","x_mm","y_mm","width_mm","height_mm","rotated","kerf_mm","trim_mm"],...sheets.sheets.flatMap(s=>s.parts.map(p=>[compiled.planFingerprint,group.materialId,group.thicknessMm,s.widthMm,s.heightMm,s.index+1,p.partId,p.x,p.y,p.widthMm,p.heightMm,String(p.rotated),kerf,trim]))])}>{sr?"Izvezi raspored ploča":"Export sheet layout"}</button></>:<p role="status">{sr?"Raspored nije ostvariv ili plan ima greške.":"Layout infeasible or plan has errors."}</p>}
    </>}
    {bars.length>0&&<><h3>{sr?"Optimizacija letvi prema preseku":"Timber optimization by cross-section"}</h3><label><span>{sr?"Dužina kupljene letve (mm)":"Stock length (mm)"}</span><input type="number" min={1} max={20000} value={length} onChange={e=>setLength(Number(e.target.value))}/></label>
      {bars.map(g=><div key={g.key}><strong>{g.key}</strong>{g.bars?<><p>{g.bars.length} × {length} mm</p><ul>{g.bars.map((b,i)=><li key={i}>{i+1}: {b.cuts.map(c=>c.id+" "+c.lengthMm+" mm").join(", ")} · {sr?"ostatak":"offcut"} {b.remainingMm} mm</li>)}</ul></>:<p>{sr?"Neodgovarajuća dužina":"Incompatible length"}</p>}</div>)}
      <button type="button" disabled={bars.some(g=>!g.bars)} onClick={()=>downloadCutCsv(compiled.planFingerprint+"-linear-layout.csv",[["fingerprint","group","bar","cut","start_mm","length_mm","stock_length_mm","kerf_mm","trim_mm"],...bars.flatMap(g=>(g.bars??[]).flatMap((b,i)=>b.cuts.map(c=>[compiled.planFingerprint,g.key,i+1,c.id,c.startMm,c.lengthMm,length,kerf,trim])))])}>{sr?"Izvezi raspored letvi":"Export timber layout"}</button>
    </>}
    <p>{sr?"Rezerva i presek se proveravaju u radionici. Rezultati ne menjaju kanonski BOM ili budžet.":"Verify allowances and profile at the workshop. Results do not change the canonical BOM or budget."}</p>
  </details>;
}
