"use client";
import {useMemo,useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import {parseHourlySeries,MAX_HOURLY_SERIES_CHARS} from "@/lib/practical/hourly-series";
import {twoNodeScenario,type ThermalNodeInputs} from "@/lib/practical/two-node-thermal";
import {downloadCutCsv} from "@/components/practical/cut-order";
const fields: Array<[keyof ThermalNodeInputs,string,string]>= [
 ["airInitialC","Početna temperatura vazduha (°C)","Initial air temperature (°C)"],
 ["massInitialC","Početna temperatura mase (°C)","Initial mass temperature (°C)"],
 ["airCapacityJk","Toplotni kapacitet vazduha (J/K)","Air heat capacity (J/K)"],
 ["massCapacityJk","Toplotni kapacitet mase (J/K)","Mass heat capacity (J/K)"],
 ["airOutsideWk","Vazduh – spolja (W/K)","Air – outdoors (W/K)"],
 ["airMassWk","Vazduh – masa (W/K)","Air – mass (W/K)"],
 ["massOutsideWk","Masa – spolja (W/K)","Mass – outdoors (W/K)"]
];
export function TwoNodeScenario({locale}:{locale:AppLocale}){
 const sr=locale==="sr";
 const [values,setValues]=useState<Partial<Record<keyof ThermalNodeInputs,string>>>({});
 const [outside,setOutside]=useState(""),[airGain,setAirGain]=useState(""),[massGain,setMassGain]=useState("");
 const [duration,setDuration]=useState(24),[vent,setVent]=useState("");
 const curve=useMemo(()=>{
  const p=Object.fromEntries(fields.map(([key])=>[key,values[key]?.trim()?Number(values[key]):NaN])) as ThermalNodeInputs;
  const temps=parseHourlySeries(outside,duration),air=parseHourlySeries(airGain,duration),mass=parseHourlySeries(massGain,duration);
  const variable=vent.trim()?parseHourlySeries(vent,duration):null;
  if(!temps||!air||!mass||(vent.trim()&&!variable))return null;
  const hours=temps.map((outsideC,i)=>({outsideC,airGainW:air[i],massGainW:mass[i],additionalAirOutsideWk:variable?.[i]}));
  const fine=twoNodeScenario(p,hours,30),coarse=twoNodeScenario(p,hours,60);
  if(!fine||!coarse)return null;
  return {fine,delta:Math.max(...fine.flatMap((v,i)=>[Math.abs(v.airC-coarse[i].airC),Math.abs(v.massC-coarse[i].massC)]))};
 },[values,outside,airGain,massGain,duration,vent]);
 const f=(n:number)=>n.toLocaleString(sr?"sr-RS":"en",{maximumFractionDigits:2});
 const lo=curve?Math.min(...curve.fine.flatMap(p=>[p.airC,p.massC])):0;
 const hi=curve?Math.max(...curve.fine.flatMap(p=>[p.airC,p.massC])):1;
 const y=(v:number)=>180-150*(v-lo)/Math.max(1,hi-lo);
 return <details className="budget-panel"><summary>{sr?"Napredni termički scenario sa dva čvora":"Advanced two-node thermal scenario"}</summary>
  <p>{sr?"Odvojeni bilansi vazduha i efektivne toplotne mase. Parametre unesite na osnovu nezavisnih procena/merenja. Nema podrazumevane toplote životinje, grejanja niti preporuke bezbedne temperature.":"Separate air and effective thermal-mass balances. Enter independently estimated/measured parameters. No default animal heat, heating or safe temperature recommendation."}</p>
  <label><span>{sr?"Trajanje (sati)":"Duration (hours)"}</span><select value={duration} onChange={e=>setDuration(Number(e.target.value))}><option value={24}>24</option><option value={168}>168</option></select></label>
  <label><span>{sr?"Dodatni satni gubici vazduha (W/K), opciono":"Additional hourly air conductance (W/K), optional"}</span><textarea maxLength={MAX_HOURLY_SERIES_CHARS} rows={2} value={vent} onChange={e=>setVent(e.target.value)}/></label><p>{sr?"Prazno znači bez dodatnog gubitka iznad unetog osnovnog koeficijenta; nije automatski proračun ventilacije.":"Blank means no additional conductance above the specified baseline, not automatic ventilation calculation."}</p>
  {fields.map(([key,ss,ee])=><label key={key}><span>{sr?ss:ee}</span><input type="number" step="any" value={values[key]??""} onChange={e=>setValues(prev=>({...prev,[key]:e.target.value}))}/></label>)}
  {([[outside,setOutside,"Satne spoljne temperature (°C)","Hourly outdoor temperatures (°C)"],[airGain,setAirGain,"Satni dobici vazduha (W)","Hourly air heat gains (W)"],[massGain,setMassGain,"Satni dobici mase (W)","Hourly mass heat gains (W)"]] as const).map(([value,set,ss,ee])=><label key={ee}><span>{sr?ss:ee} · {sr?"razmaci":"spaces"}</span><textarea maxLength={MAX_HOURLY_SERIES_CHARS} rows={2} value={value} onChange={e=>set(e.target.value)}/></label>)}
  {curve?<div role="status">
   <svg viewBox="0 0 480 220" width="100%" role="img" aria-label={sr?"Temperatura vazduha i mase po satima":"Hourly air and mass temperature"}>
    <line x1={35} y1={180} x2={465} y2={180} stroke="currentColor"/><line x1={35} y1={30} x2={35} y2={180} stroke="currentColor"/>
    <text x={5} y={30} fontSize={10} fill="currentColor">{f(hi)}</text><text x={5} y={180} fontSize={10} fill="currentColor">{f(lo)}</text>
    <polyline fill="none" stroke="#176f9f" strokeWidth={2} points={curve.fine.map(p=>(35+p.hour*430/duration)+","+y(p.airC)).join(" ")}/>
    <polyline fill="none" stroke="#a14b20" strokeWidth={2} strokeDasharray="5 3" points={curve.fine.map(p=>(35+p.hour*430/duration)+","+y(p.massC)).join(" ")}/>
    {[0,duration/4,duration/2,duration*3/4,duration].map(h=><text key={h} x={35+h*430/duration} y={200} textAnchor="middle" fontSize={11} fill="currentColor">{h}h</text>)}
   </svg>
   <p>{sr?"Plava: vazduh; isprekidana: masa.":"Blue: air; dashed: mass."}</p>
   <p>{sr?"Najveća razlika rezultata na koraku 30 i 60 s":"Largest difference between 30 and 60 s steps"}: {f(curve.delta)} °C. {sr?"Ovo nije procena ukupne greške modela.":"This is not an estimate of total model error."}</p>
   <details><summary>{sr?"Satni rezultati":"Hourly results"}</summary><table><thead><tr><th>h</th><th>{sr?"Vazduh":"Air"} °C</th><th>{sr?"Masa":"Mass"} °C</th></tr></thead><tbody>{curve.fine.map(p=><tr key={p.hour}><td>{p.hour}</td><td>{f(p.airC)}</td><td>{f(p.massC)}</td></tr>)}</tbody></table></details>
   <button type="button" onClick={()=>downloadCutCsv("thermal-two-node.csv",[["hour","air_c","mass_c"],...curve.fine.map(p=>[p.hour,p.airC,p.massC])])}>{sr?"Izvezi CSV":"Export CSV"}</button>
  </div>:<p role="status">{sr?"Unesite sve validne parametre i izabrani broj satnih vrednosti svake serije.":"Enter all valid parameters and the selected number of hourly values per series."}</p>}
  <p>{sr?"Pojednostavljen RC model, implicitni Euler. Nije EnergyPlus, CFD, simulacija vlage ili potvrda dobrobiti životinje.":"Simplified RC model, implicit Euler. Not EnergyPlus, CFD, moisture simulation or animal welfare certification."} <a href="https://energyplus.readthedocs.io/en/stable/guides/engineering-reference/2.1-basis-for-the-zone-and-air-system-integration.html" target="_blank" rel="noreferrer">EnergyPlus</a></p>
 </details>;
}
