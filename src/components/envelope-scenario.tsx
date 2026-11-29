"use client";
import {useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import {envelopeScenario} from "@/lib/practical/quantity-scenarios";
const fields=[["areaM2","Površina (m²)","Area (m²)"],["uWm2K","U (W/m²K)","U (W/m²K)"],["bridgeLengthM","Dužina mosta (m)","Bridge length (m)"],["psiWmK","Linearni koeficijent ψ (W/mK)","Linear coefficient ψ (W/mK)"],["pointWk","Zbir tačkastih mostova χ (W/K)","Sum of point bridges χ (W/K)"],["deltaC","Unutra minus spolja (K)","Indoor minus outdoor (K)"],["irradianceWm2","Sunčevo zračenje (W/m²)","Solar irradiance (W/m²)"],["sunlitM2","Osvetljena površina (m²)","Sunlit area (m²)"],["absorptivity","Apsorptivnost (0–1)","Absorptivity (0–1)"]] as const;
export function EnvelopeScenario({locale}:{locale:AppLocale}){
 const sr=locale==="sr";
 const [values,setValues]=useState<Record<string,string>>({});
 const data=Object.fromEntries(fields.map(([key])=>[key,values[key]?.trim()?Number(values[key]):NaN])) as Parameters<typeof envelopeScenario>[0];
 const result=envelopeScenario(data);
 const f=(n:number)=>n.toLocaleString(sr?"sr-RS":"en",{maximumFractionDigits:2});
 return <details className="budget-panel"><summary>{sr?"Toplotni mostovi i sunčevo zračenje":"Thermal bridges and solar absorption"}</summary>
  <p>{sr?"Unesite nezavisno utvrđene U, ψ i χ, bez dupliranja toplotnih puteva. Izračunava se samo zadati stacionarni prolaz toplote i apsorpcija na spoljašnjoj površini. Apsorpcija nije unutrašnji toplotni dobitak i nije procena pregrevanja.":"Supply independently determined U, ψ and χ, without double-counting heat paths. Calculates specified steady-state transmission and exterior surface absorption only. Absorption is not interior heat gain or overheating prediction."}</p>
  {fields.map(([key,ss,ee])=><label key={key}><span>{sr?ss:ee}</span><input type="number" step="any" value={values[key]??""} onChange={e=>setValues(old=>({...old,[key]:e.target.value}))}/></label>)}
  {result?<dl><dt>H · {sr?"ravni deo":"plane"}</dt><dd>{f(result.planeWk)} W/K</dd><dt>H · {sr?"mostovi":"bridges"}</dt><dd>{f(result.bridgeWk)} W/K</dd><dt>H · {sr?"zbir":"total"}</dt><dd>{f(result.totalWk)} W/K</dd><dt>{sr?"Prolaz toplote":"Heat transmission"}</dt><dd>{f(result.transmissionW)} W</dd><dt>{sr?"Apsorbovano spolja":"Exterior absorbed"}</dt><dd>{f(result.absorbedSolarW)} W</dd></dl>:<p role="status">{sr?"Potrebni su svi validni parametri.":"All valid parameters required."}</p>}
  <p>{sr?"Nema automatskih koeficijenata, modeliranja ventilacije ili proračuna bezbedne temperature.":"No automatic coefficients, ventilation modelling or safe-temperature calculation."}</p>
 </details>;
}
