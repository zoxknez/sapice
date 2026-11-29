"use client";
import {useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import {beamScenario,momentScenario} from "@/lib/practical/static-scenarios";

const beamFields=[["spanMm","Raspon (mm)","Span (mm)"],["widthMm","Širina preseka (mm)","Section width (mm)"],["heightMm","Visina preseka u smeru savijanja (mm)","Section depth along bending axis (mm)"],["elasticModulusMpa","Modul elastičnosti E (MPa)","Elastic modulus E (MPa)"],["lineLoadNmm","Ravnomerno linijsko opterećenje (N/mm)","Uniform line load (N/mm)"]] as const;
const momentFields=[["weightN","Težina (N)","Weight (N)"],["weightArmM","Krak težine (m)","Weight lever arm (m)"],["lateralN","Bočna sila (N)","Lateral force (N)"],["lateralArmM","Krak bočne sile (m)","Lateral lever arm (m)"],["upliftN","Sila podizanja (N)","Uplift force (N)"],["upliftArmM","Krak podizanja (m)","Uplift lever arm (m)"]] as const;
export function StaticScenarios({locale}:{locale:AppLocale}){
 const sr=locale==="sr";
 const [values,setValues]=useState<Record<string,string>>({});
 const read=(fields:readonly (readonly [string,string,string])[])=>Object.fromEntries(fields.map(([k])=>[k,values[k]?.trim()?Number(values[k]):NaN]));
 const beam=beamScenario(read(beamFields) as Parameters<typeof beamScenario>[0]);
 const moment=momentScenario(read(momentFields) as Parameters<typeof momentScenario>[0]);
 const fields=(rows:readonly (readonly [string,string,string])[])=>rows.map(([key,ss,ee])=><label key={key}><span>{sr?ss:ee}</span><input type="number" min={0} step="any" value={values[key]??""} onChange={e=>setValues(old=>({...old,[key]:e.target.value}))}/></label>);
 const f=(n:number)=>n.toLocaleString(sr?"sr-RS":"en",{maximumFractionDigits:3});
 return <details className="budget-panel"><summary>{sr?"Idealizovani statički scenariji":"Idealized static scenarios"}</summary>
  <h3>{sr?"Prosta greda sa ravnomernim opterećenjem":"Simply supported beam with uniform load"}</h3>
  <p>{sr?"Pravougaoni konstantni presek, prosto oslonjena greda, mali ugibi i linearna elastičnost. Unesite nezavisno utvrđen E u smeru savijanja i linijsko opterećenje. Ovo nije proračun ploče, spojeva, izvijanja, nosivosti ili dozvoljenog opterećenja.":"Rectangular constant section, simply supported beam, small deflections and linear elasticity. Supply independently determined E along the bending direction and line load. Not a plate, connection, buckling, capacity or allowable load calculation."}</p>
  {fields(beamFields)}
  {beam?<dl><dt>{sr?"Reakcija po osloncu":"Reaction per support"}</dt><dd>{f(beam.supportReactionN)} N</dd><dt>{sr?"Najveći moment":"Peak moment"}</dt><dd>{f(beam.bendingMomentNmm)} N·mm</dd><dt>{sr?"Najveći elastični ugib":"Peak elastic deflection"}</dt><dd>{f(beam.deflectionMm)} mm</dd><dt>{sr?"Napon savijanja":"Bending stress"}</dt><dd>{f(beam.bendingStressMpa)} MPa</dd></dl>:<p role="status">{sr?"Unesite sve validne podatke.":"Enter all valid inputs."}</p>}
  <h3>{sr?"Bilans momenata oko izabrane ivice":"Moment balance around a nominated edge"}</h3>
  <p>{sr?"Unesite sile i njihove normalne krake. Pretpostavka: težina stabilizuje, a bočna sila i podizanje deluju u smeru prevrtanja. Ne obuhvata sidrenje, klizanje, dinamička opterećenja ili faktore sigurnosti.":"Supply forces and perpendicular lever arms. Assumes weight restores and lateral/uplift forces overturn. Excludes anchors, sliding, dynamics and safety factors."}</p>
  {fields(momentFields)}
  {moment?<dl><dt>{sr?"Stabilizujući moment":"Restoring moment"}</dt><dd>{f(moment.restoringNm)} N·m</dd><dt>{sr?"Suprotni moment":"Overturning moment"}</dt><dd>{f(moment.overturningNm)} N·m</dd><dt>{sr?"Razlika zadatih momenata":"Difference of specified moments"}</dt><dd>{f(moment.netNm)} N·m</dd></dl>:<p role="status">{sr?"Unesite sve validne podatke.":"Enter all valid inputs."}</p>}
  <p>{sr?"Pozitivan rezultat nije dokaz stabilnosti. Za konstrukciju i sidrenje potreban je stručni pregled.":"A positive result does not establish stability. Construction and anchorage require professional review."}</p>
 </details>;
}
