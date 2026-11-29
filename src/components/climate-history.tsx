"use client";
import {useState} from "react";
import {powerUrl,summarizePower,type PowerParameter} from "@/lib/practical/climate";
import type {AppLocale} from "@/i18n/routing";
const labels:Record<PowerParameter,[string,string,string]>={T2M_MIN:["Minimalna dnevna temperatura","Daily minimum temperature","°C"],T2M_MAX:["Maksimalna dnevna temperatura","Daily maximum temperature","°C"],RH2M:["Relativna vlažnost","Relative humidity","%"],PRECTOTCORR:["Dnevne padavine","Daily precipitation","mm"],WS10M:["Brzina vetra na 10 m (dnevni prosek)","Wind at 10 m (daily mean)","m/s"],ALLSKY_SFC_SW_DWN:["Dnevno Sunčevo zračenje","Daily solar irradiation","kWh/m²/day"]};
export function ClimateHistory({locale}:{locale:AppLocale}) {
  const sr=locale==="sr";
  const [lat,setLat]=useState(""),[lon,setLon]=useState(""),[year,setYear]=useState("2025");
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[result,setResult]=useState<ReturnType<typeof summarizePower>>(null),[source,setSource]=useState("");
  const url=lat.trim()&&lon.trim()?powerUrl(Number(lat),Number(lon),Number(year)):null;
  async function load(){
    if(!url||busy)return;
    setBusy(true);setMessage("");setResult(null);
    try{
      const cached=sessionStorage.getItem("sapice:power:"+url);
      const raw:unknown=cached?JSON.parse(cached):await (async()=>{const response=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!response.ok)throw new Error("HTTP "+response.status);return response.json();})();
      const next=summarizePower(raw);
      if(!next)throw new Error("No valid daily series");
      setResult(next);setSource(url);
      try{sessionStorage.setItem("sapice:power:"+url,JSON.stringify(raw));}catch{/* storage unavailable */}
    }catch{setMessage(sr?"Podaci nisu dostupni. Otvorite izvor i uvezite njegov JSON ručno.":"Data unavailable. Open the source and import its JSON manually.");}finally{setBusy(false);}
  }
  const f=(n:number|null)=>n===null?"—":n.toLocaleString(sr?"sr-RS":"en",{maximumFractionDigits:2});
  return <section className="section-inline" id="climate-history">
    <h2>{sr?"Klimatski podaci za lokaciju":"Climate history for a location"}</h2>
    <p>{sr?"Unesite približne koordinate i završenu godinu. Na zahtev se koordinate šalju NASA POWER-u. Podaci prostorne mreže nisu merenja na mestu, prognoza niti projektna opterećenja.":"Enter approximate coordinates and a completed year. On request, coordinates are sent to NASA POWER. Gridded data are not on-site measurements, a forecast or design loads."}</p>
    <div className="budget-panel">
      <label><span>{sr?"Geografska širina":"Latitude"}</span><input type="number" min={-90} max={90} step="any" value={lat} onChange={e=>setLat(e.target.value)}/></label>
      <label><span>{sr?"Geografska dužina":"Longitude"}</span><input type="number" min={-180} max={180} step="any" value={lon} onChange={e=>setLon(e.target.value)}/></label>
      <label><span>{sr?"Godina":"Year"}</span><input type="number" min={1984} max={new Date().getUTCFullYear()-1} value={year} onChange={e=>setYear(e.target.value)}/></label>
      <button type="button" disabled={!url||busy} onClick={load}>{busy?(sr?"Učitavanje…":"Loading…"):(sr?"Preuzmi podatke":"Fetch data")}</button>
      {url&&<a href={url} target="_blank" rel="noreferrer">{sr?"Otvori NASA POWER JSON":"Open NASA POWER JSON"}</a>}
      <label><span>{sr?"Ili uvezite preuzeti JSON":"Or import downloaded JSON"}</span><input type="file" accept=".json,application/json" disabled={busy} onChange={async e=>{
        const file=e.target.files?.[0];setResult(null);setMessage("");if(!file)return;
        try{if(file.size>2_000_000)throw new Error("Too large");const next=summarizePower(JSON.parse(await file.text()));if(!next)throw new Error("Invalid data");setResult(next);setSource("");}catch{setMessage(sr?"Nevažeći JSON ili datoteka prevelika.":"Invalid JSON or file too large.");}
      }}/></label>
      <p role="status">{message}</p>
    </div>
    {result&&<div aria-live="polite"><p>{source?<a href={source} target="_blank" rel="noreferrer">{sr?"Izvor rezultata":"Result source"}</a>:(sr?"Uvezena datoteka (poreklo proveriti).":"Imported file (verify provenance).")}</p>
      <div style={{overflowX:"auto"}}><table><thead><tr><th>{sr?"Veličina":"Parameter"}</th><th>Min</th><th>Max</th><th>{sr?"Prosek":"Mean"}</th><th>{sr?"Dani sa podacima":"Valid days"}</th></tr></thead><tbody>{result.map(item=><tr key={item.key}><th>{labels[item.key][sr?0:1]} ({labels[item.key][2]})</th><td>{f(item.min)}</td><td>{f(item.max)}</td><td>{f(item.mean)}</td><td>{item.valid}/{item.expected}</td></tr>)}</tbody></table></div>
      <p>{sr?"Podaci o snegu, udarima vetra i lokalnim uslovima nisu obuhvaćeni. Proveriti zaklon, senku i suvu podlogu na terenu.":"Snow loads, wind gusts and site conditions are not covered. Check shelter, shade and dry ground on site."}</p>
    </div>}
    <p><a href="https://power.larc.nasa.gov/docs/services/api/temporal/daily/" target="_blank" rel="noreferrer">NASA POWER · Daily API</a></p>
  </section>;
}
