"use client";
import {useEffect,useRef,useState} from "react";
import {powerUrl,summarizePower,readPowerResponse,MAX_POWER_BYTES,type PowerParameter} from "@/lib/practical/climate";
import type {AppLocale} from "@/i18n/routing";
const labels:Record<PowerParameter,[string,string,string]>={T2M_MIN:["Minimalna dnevna temperatura","Daily minimum temperature","°C"],T2M_MAX:["Maksimalna dnevna temperatura","Daily maximum temperature","°C"],RH2M:["Relativna vlažnost","Relative humidity","%"],PRECTOTCORR:["Dnevne padavine","Daily precipitation","mm"],WS10M:["Brzina vetra na 10 m (dnevni prosek)","Wind at 10 m (daily mean)","m/s"],ALLSKY_SFC_SW_DWN:["Dnevno Sunčevo zračenje","Daily solar irradiation","kWh/m²/day"]};
export function ClimateHistory({locale}:{locale:AppLocale}) {
  const sr=locale==="sr";
  const [lat,setLat]=useState(""),[lon,setLon]=useState(""),[year,setYear]=useState("2025");
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[result,setResult]=useState<ReturnType<typeof summarizePower>>(null),[source,setSource]=useState("");
  const url=lat.trim()&&lon.trim()?powerUrl(Number(lat),Number(lon),Number(year)):null;
  const active=useRef<AbortController|null>(null);
  useEffect(()=>()=>{active.current?.abort();active.current=null;},[]);
  async function load(){
    if(!url||active.current)return;
    const controller=new AbortController();
    active.current=controller;
    const timeout=window.setTimeout(()=>controller.abort(),20000);
    setBusy(true);setMessage("");setResult(null);setSource("");
    try{
      const key="sapice:power:"+url,selectedYear=Number(year);
      let next:ReturnType<typeof summarizePower>=null;
      try{
        const cached=sessionStorage.getItem(key);
        if(cached&&new TextEncoder().encode(cached).length<=MAX_POWER_BYTES)next=summarizePower(JSON.parse(cached),selectedYear);
      }catch{/* unreadable cache must not block a fresh request */}
      if(!next){
        const response=await fetch(url,{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"});
        const raw=await readPowerResponse(response);
        next=summarizePower(raw,selectedYear);
        if(!next)throw Error("Invalid daily series");
        if(active.current===controller&&!controller.signal.aborted){
          try{sessionStorage.setItem(key,JSON.stringify(raw));}catch{/* storage unavailable */}
        }
      }
      if(active.current===controller&&!controller.signal.aborted){setResult(next);setSource(url);}
    }catch{if(active.current===controller)setMessage(sr?"Podaci nisu dostupni. Otvorite izvor i uvezite njegov JSON ručno.":"Data unavailable. Open the source and import its JSON manually.");}
    finally{window.clearTimeout(timeout);if(active.current===controller){active.current=null;setBusy(false);}}
  }
  const f=(n:number|null)=>n===null?"—":n.toLocaleString(sr?"sr-RS":"en",{maximumFractionDigits:2});
  return <section className="section-inline" id="climate-history">
    <h2>{sr?"Klimatski podaci za lokaciju":"Climate history for a location"}</h2>
    <p>{sr?"Unesite približne koordinate i završenu godinu. Na zahtev se koordinate šalju NASA POWER-u. Podaci prostorne mreže nisu merenja na mestu, prognoza niti projektna opterećenja.":"Enter approximate coordinates and a completed year. On request, coordinates are sent to NASA POWER. Gridded data are not on-site measurements, a forecast or design loads."}</p>
    <div className="budget-panel">
      <label><span>{sr?"Geografska širina":"Latitude"}</span><input disabled={busy} type="number" min={-90} max={90} step="any" value={lat} onChange={e=>setLat(e.target.value)}/></label>
      <label><span>{sr?"Geografska dužina":"Longitude"}</span><input disabled={busy} type="number" min={-180} max={180} step="any" value={lon} onChange={e=>setLon(e.target.value)}/></label>
      <label><span>{sr?"Godina":"Year"}</span><input disabled={busy} type="number" min={1984} max={new Date().getUTCFullYear()-1} value={year} onChange={e=>setYear(e.target.value)}/></label>
      <button type="button" disabled={!url||busy} onClick={load}>{busy?(sr?"Učitavanje…":"Loading…"):(sr?"Preuzmi podatke":"Fetch data")}</button>
      {url&&<a href={url} target="_blank" rel="noreferrer">{sr?"Otvori NASA POWER JSON":"Open NASA POWER JSON"}</a>}
      <label><span>{sr?"Ili uvezite preuzeti JSON":"Or import downloaded JSON"}</span><input type="file" accept=".json,application/json" disabled={busy} onChange={async e=>{
        const file=e.target.files?.[0];e.target.value="";if(!file||active.current)return;
        const controller=new AbortController();active.current=controller;
        setBusy(true);setResult(null);setSource("");setMessage("");
        try{
          if(file.size>MAX_POWER_BYTES)throw Error("Too large");
          const next=summarizePower(JSON.parse(await file.text()));
          if(!next)throw Error("Invalid data");
          if(active.current===controller)setResult(next);
        }catch{if(active.current===controller)setMessage(sr?"Nevažeći godišnji JSON ili datoteka prevelika.":"Invalid annual JSON or file too large.");}
        finally{if(active.current===controller){active.current=null;setBusy(false);}}
      }}/></label>
      <p role="status">{message}</p>
    </div>
    {result&&<div aria-live="polite"><p>{source?<a href={source} target="_blank" rel="noreferrer">{sr?"Izvor rezultata":"Result source"}</a>:(sr?"Uvezena datoteka (poreklo proveriti).":"Imported file (verify provenance).")}</p>
      <div style={{overflowX:"auto"}} tabIndex={0} role="region" aria-label={sr?"Tabela klimatskih podataka":"Climate data table"}><table><thead><tr><th>{sr?"Veličina":"Parameter"}</th><th>Min</th><th>Max</th><th>{sr?"Prosek":"Mean"}</th><th>{sr?"Validni / kalendarski dani":"Valid / calendar days"}</th></tr></thead><tbody>{result.map(item=><tr key={item.key}><th scope="row">{labels[item.key][sr?0:1]} ({labels[item.key][2]})</th><td>{f(item.min)}</td><td>{f(item.max)}</td><td>{f(item.mean)}</td><td>{item.valid}/{item.expected}</td></tr>)}</tbody></table></div>
      <p>{sr?"Podaci o snegu, udarima vetra i lokalnim uslovima nisu obuhvaćeni. Proveriti zaklon, senku i suvu podlogu na terenu.":"Snow loads, wind gusts and site conditions are not covered. Check shelter, shade and dry ground on site."}</p>
    </div>}
    <p><a className="standalone-link" href="https://power.larc.nasa.gov/docs/services/api/temporal/daily/" target="_blank" rel="noreferrer">NASA POWER · Daily API</a></p>
  </section>;
}
