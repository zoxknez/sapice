"use client";
import {useMemo,useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import {StaticScenarios} from "@/components/static-scenarios";
import {EnvelopeScenario} from "@/components/envelope-scenario";
import {TwoNodeScenario} from "@/components/two-node-scenario";
import {parseHourlySeries,MAX_HOURLY_SERIES_CHARS} from "@/lib/practical/hourly-series";
import {appliedLoads,thermalScenario} from "@/lib/practical/scenarios";
export function EngineeringScenarios({locale}:{locale:AppLocale}) {
  const sr=locale==="sr";
  const [values,setValues]=useState<Record<string,string>>({});
  const [outside,setOutside]=useState(""),[gains,setGains]=useState("");
  const n=(key:string)=>values[key]?.trim()?Number(values[key]):NaN;
  const field=(key:string,ss:string,ee:string)=><label key={key}><span>{sr?ss:ee}</span><input type="number" step="any" value={values[key]??""} onChange={e=>setValues(prev=>({...prev,[key]:e.target.value}))}/></label>;
  const loads=appliedLoads(n("w"),n("d"),n("area"),n("snow"),n("wind"));
  const curve=useMemo(()=>{
    const temps=parseHourlySeries(outside,24),q=parseHourlySeries(gains,24);
    if(!temps||!q)return null;
    const read=(key:string)=>values[key]?.trim()?Number(values[key]):NaN;
    return thermalScenario(read("initial"),read("h"),read("c"),temps.map((outsideC,i)=>({outsideC,netGainW:q[i]})));
  },[outside,gains,values]);
  const f=(x:number)=>x.toLocaleString(sr?"sr-RS":"en",{maximumFractionDigits:2});
  return <section className="section-inline" id="engineering-scenarios">
    <h2>{sr?"Inženjerski scenariji (informativno)":"Engineering scenarios (informative)"}</h2>
    <div className="budget-panel">
      <h3>{sr?"Zadata opterećenja":"Specified applied loads"}</h3>
      <p>{sr?"Unesite već utvrđeno opterećenje krova snegom i neto pritisak vetra na površinu, u kPa. Ne koristite brzinu vetra ili dubinu snega kao pritisak. Potrebne vrednosti i kombinacije utvrđuje stručnjak prema važećem nacionalnom aneksu.":"Enter already determined roof snow load and net wind pressure on a surface, in kPa. Do not substitute wind speed or snow depth for pressure. A professional determines values and combinations using the applicable national annex."}</p>
      {field("w","Horizontalna širina krova (m)","Horizontal roof width (m)")}{field("d","Horizontalna dubina krova (m)","Horizontal roof depth (m)")}{field("area","Projektovana površina zida (m²)","Projected wall area (m²)")}{field("snow","Zadato opterećenje krova snegom (kPa)","Specified roof snow load (kPa)")}{field("wind","Zadati neto pritisak vetra (kPa)","Specified net wind pressure (kPa)")}
      <p role="status">{loads?(sr?`Sila snega: ${f(loads.snowForceKn)} kN · sila vetra na zid: ${f(loads.windForceKn)} kN`:`Snow force: ${f(loads.snowForceKn)} kN · wall wind force: ${f(loads.windForceKn)} kN`):(sr?"Unesite sve validne vrednosti.":"Enter all valid values.")}</p>
      <p className="metric-disclaimer">{sr?"F = p × A. Ne računa nosivost, uzgon krova, prevrtanje, klizanje, spojeve niti sigurnost konstrukcije.":"F = p × A. Does not calculate capacity, roof uplift, overturning, sliding, connections or structural safety."} <a href="https://eurocodes.jrc.ec.europa.eu/en-eurocodes-implementation/nationally-determined-parameters" target="_blank" rel="noreferrer">JRC · Nationally determined parameters</a></p>
    </div>
    <div className="budget-panel">
      <h3>{sr?"24-časovni termički scenario":"24-hour thermal scenario"}</h3>
      <p>{sr?"Pojednostavljen model jednog čvora, samo za poređenje scenarija. Ne procenjuje bezbednu temperaturu za životinju. H mora obuhvatiti gubitke kroz omotač, ventilaciju i mostove; C se meri ili procenjuje nezavisno. Ne postoji podrazumevana toplota životinje.":"Simplified single-node model for scenario comparison only. Does not predict a safe temperature for an animal. H must include envelope, airflow and thermal bridges; C must be independently estimated or measured. No default animal heat gain."}</p>
      {field("initial","Početna temperatura (°C)","Initial temperature (°C)")}{field("h","Ukupna provodnost H (W/K)","Total conductance H (W/K)")}{field("c","Efektivni toplotni kapacitet C (J/K)","Effective heat capacity C (J/K)")}
      <label><span>{sr?"24 spoljne temperature, razdvojene razmacima (°C)":"24 outdoor temperatures separated by spaces (°C)"}</span><textarea maxLength={MAX_HOURLY_SERIES_CHARS} rows={3} value={outside} onChange={e=>setOutside(e.target.value)}/></label>
      <label><span>{sr?"24 neto toplotna dobitka (W), razdvojena razmacima":"24 net heat gains (W), separated by spaces"}</span><textarea maxLength={MAX_HOURLY_SERIES_CHARS} rows={3} value={gains} onChange={e=>setGains(e.target.value)}/></label>
      {curve?<div role="status"><p>Min: {f(Math.min(...curve))} °C · Max: {f(Math.max(...curve))} °C</p><ol start={0}>{curve.map((v,i)=><li key={i}>{i} h: {f(v)} °C</li>)}</ol></div>:<p role="status">{sr?"Potrebni su validni parametri i 24 decimalne vrednosti po seriji (H > 0 do 100.000 W/K, C od 1 do 10¹⁰ J/K). Rezultat van numeričkog opsega modela nije prikazan.":"Valid parameters and 24 decimal samples per series are required (H > 0 up to 100,000 W/K, C from 1 to 10¹⁰ J/K). Results outside the numerical model range are not shown."}</p>}
      <p className="metric-disclaimer">{sr?"Ne obuhvata zasebne površinske temperature, vlažnost, promene protoka ili prostornu raspodelu toplote. Ne koristiti za odabir grejača niti kao dokaz zaštite od pregrevanja.":"Does not model separate surface temperatures, humidity, variable air exchange or spatial heat distribution. Do not use for heater selection or proof of protection against overheating."} <a href="https://energyplus.readthedocs.io/en/v26.2.0/guides/engineering-reference/2.1-basis-for-the-zone-and-air-system-integration.html" target="_blank" rel="noreferrer">EnergyPlus · heat balance</a></p>
    </div>
    <TwoNodeScenario locale={locale}/>
    <EnvelopeScenario locale={locale}/>
    <StaticScenarios locale={locale}/>
  </section>;
}
