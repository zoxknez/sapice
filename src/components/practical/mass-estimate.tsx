"use client";
import {useMemo,useState} from "react";
import type {CompiledPracticalModel} from "@/lib/practical/compiler";
import type {AppLocale} from "@/i18n/routing";
import {materialVolumes,quantityMass} from "@/lib/practical/quantity-scenarios";
import {materialLibrary} from "@/data/material-library";
import {formatDecimal} from "@/lib/number-format";
export function MassEstimate({compiled,locale}:{compiled:CompiledPracticalModel;locale:AppLocale}){
 const sr=locale==="sr";
 const [density,setDensity]=useState<Record<string,string>>({});
 const volumes=useMemo(()=>materialVolumes(compiled),[compiled]);
 const mass=quantityMass(volumes,Object.fromEntries(Object.entries(density).map(([k,v])=>[k,v.trim()?Number(v):NaN])));
 if(!volumes.length||compiled.geometryIssues.length||compiled.invariantViolations.length)return null;
 return <details className="budget-panel"><summary>{sr?"Procena mase modelovanih delova":"Estimated mass of modelled parts"}</summary>
  <p>{sr?"Unesite stvarnu gustinu proizvoda (kg/m³). Obračun koristi neto zapreminu projektovanih ploča i popisanih letvi, bez okova, pokrivača, posteljine, lepka i nemodelovanih delova. Nije procena bezbednog podizanja ili transporta.":"Enter actual product density (kg/m³). Uses net volume of designed panels and listed timber, excluding hardware, covering, bedding, glue and unmodelled parts. Not a safe lifting or transport assessment."}</p>
  {mass.lines.map(row=><label key={row.materialId}><span>{materialLibrary[row.materialId]?.[sr?"nameSr":"nameEn"]??row.materialId} · {formatDecimal(row.volumeM3, 5, locale)} m³ · {row.kg===null?"—":formatDecimal(row.kg, 2, locale)+" kg"}</span><input type="number" min={1} max={30000} step="any" value={density[row.materialId]??""} onChange={e=>setDensity(v=>({...v,[row.materialId]:e.target.value}))}/></label>)}
  <p role="status">{sr?"Poznata parcijalna masa":"Known partial mass"}: {formatDecimal(mass.knownKg, 2, locale)} kg · {mass.unknown} {sr?"bez gustine":"without density"}</p>
 </details>;
}
