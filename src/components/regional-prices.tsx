"use client";

import {useEffect, useRef, useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import {writeLocalSnapshot,isCurrentSnapshot} from "@/lib/local-snapshot";
import {validDate} from "@/lib/catalog/local-projects";
import {parsePriceProfile, type PriceProfile} from "@/lib/catalog/budget";

type Saved = {name: string; region: string; observedOn: string; profile: PriceProfile};
const key = "sapice:regional-prices:v1";

export function RegionalPrices({locale, profile, onLoad}: {locale: AppLocale; profile: PriceProfile; onLoad: (profile: PriceProfile) => void}) {
  const sr = locale === "sr";
  const [saved, setSaved] = useState<Saved[]>([]);
  const [ready,setReady]=useState(false);
  const snapshot=useRef<string|null|undefined>(undefined);
  const [name, setName] = useState("");
  const [region, setRegion] = useState("");
  const [observedOn, setObservedOn] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored=localStorage.getItem(key);
        const raw:unknown=JSON.parse(stored??"[]");
        if(!Array.isArray(raw)||raw.length>30||raw.some(item=>!item||typeof item.name!=="string"||!item.name.trim()||item.name.length>80||typeof item.region!=="string"||!item.region.trim()||item.region.length>100||!validDate(item.observedOn)||item.profile?.version!==1||!["RSD","EUR","USD","GBP"].includes(item.profile.currency)||!item.profile.prices||typeof item.profile.prices!=="object"||Array.isArray(item.profile.prices)||Object.keys(parsePriceProfile(item.profile).prices).length!==Object.keys(item.profile.prices).length))throw Error("invalid");
        setSaved(raw.map(item=>({name:item.name,region:item.region,observedOn:item.observedOn,profile:parsePriceProfile(item.profile)})));
        snapshot.current=stored;setReady(true);
      } catch {setNotice(sr?"Sačuvani profili nisu čitljivi; neće biti prepisani.":"Saved profiles are unreadable; they will not be overwritten.");}
    }, 0);
    return () => window.clearTimeout(timer);
  }, [sr]);
  function persist(next: Saved[]) {
    try {
      if(!ready)return;
      const serialized=JSON.stringify(next);
      const result=writeLocalSnapshot(localStorage,key,snapshot.current,serialized);
      if(result!=="OK"){setNotice(result==="STALE"?(sr?"Profili su promenjeni na drugoj stranici. Osvežite stranicu.":"Profiles changed elsewhere. Reload the page."):(sr?"Lokalno čuvanje nije dostupno.":"Local storage is unavailable."));return;}
      snapshot.current=serialized;
      setSaved(next);
      setNotice(sr ? "Sačuvano u ovom pregledaču." : "Saved in this browser.");
    } catch {setNotice(sr ? "Lokalno čuvanje nije dostupno." : "Local storage is unavailable.");}
  }
  return <details className="price-editor">
    <summary>{sr ? "Regionalni profili i izvori cena" : "Regional profiles and price sources"}</summary>
    <p className="field-help">{sr ? "Unesite svoje cene ispod, zatim sačuvajte profil za grad ili dobavljača. Profili se ne sinhronizuju i nisu automatski tržišni cenovnici." : "Enter your prices below, then save a profile for a city or supplier. Profiles are local and are not automatically updated market price lists."}</p>
    <label><span>{sr ? "Naziv profila" : "Profile name"}</span><input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></label>
    <label><span>{sr ? "Region / dobavljač" : "Region / supplier"}</span><input value={region} maxLength={100} onChange={(e) => setRegion(e.target.value)} /></label>
    <label><span>{sr ? "Datum provere cena" : "Price observation date"}</span><input type="date" value={observedOn} onChange={(e) => setObservedOn(e.target.value)} /></label>
    <button type="button" disabled={!ready || !name.trim() || !region.trim() || !validDate(observedOn) || !Object.keys(profile.prices).length || saved.length >= 30} onClick={() => persist([...saved, {name: name.trim(), region: region.trim(), observedOn, profile}])}>{sr ? "Sačuvaj aktivni profil" : "Save active profile"}</button>
    <p role="status">{notice}</p>
    {saved.map((item, i) => <div key={i} className="price-row">
      <span>{item.name} · {item.region} · {item.observedOn} · {item.profile.currency}</span>
      <button type="button" onClick={() => {if(!isCurrentSnapshot(localStorage,key,snapshot.current)){setNotice(sr?"Osvežite stranicu pre učitavanja.":"Reload before loading.");return;}if(window.confirm(sr?"Zameniti aktivne cene ovim profilom?":"Replace active prices with this profile?"))onLoad(parsePriceProfile(item.profile));}}>{sr ? "Učitaj (zameni aktivne cene)" : "Load (replace active prices)"}</button>
      <button type="button" onClick={() => {if(window.confirm(sr?"Obrisati ovaj profil?":"Delete this profile?"))persist(saved.filter((_, index) => index !== i));}}>{sr ? "Obriši" : "Remove"}</button>
    </div>)}
    <h3>{sr ? "Primeri javno objavljenih ponuda u Srbiji" : "Examples of published Serbian supplier offers"}</h3>
    <p className="field-help">{sr ? "Pronađeno 29.11.2026; stranice mogu biti zastarele. Nije potvrđena raspoloživost, PDV ili dostava. Ove cene se namerno ne primenjuju automatski na druge debljine ili formate." : "Retrieved 2026-11-29; pages may be stale. Availability, VAT and delivery are unconfirmed. These prices are deliberately not applied automatically to other thicknesses or formats."}</p>
    <ul>
      <li><a href="https://www.pinoles.com/proizvod/kb12-osb3-125x250/" target="_blank" rel="noreferrer">Pinoles · OSB/3 2500 × 1250 × 12 mm · 1,119 RSD/m²</a> ({sr ? "cena po m², ne po tabli" : "price per m², not per sheet"})</li>
      <li><a href="https://varnicakomerc.rs/product/osb-ploca-12mm-2500x1250mm/" target="_blank" rel="noreferrer">Varnica Komerc, Vršac · OSB 2500 × 1250 × 12 mm · 2,280 RSD</a> ({sr ? "proveriti klasu i jedinicu prodaje" : "verify grade and sales unit"})</li>
      <li><a href="https://velog.rs/termoizolacija" target="_blank" rel="noreferrer">Velog · EPS AF 17gr 30 mm, 500 × 1000 mm · 234 RSD/m²</a> ({sr ? "proveriti minimalnu prodajnu količinu" : "verify minimum order quantity"})</li>
      <li><a href="https://stancomp.rs/product?slug=stirodur-3cm" target="_blank" rel="noreferrer">Stancomp · XPS 30 mm 1250 × 600 mm · 545 RSD/m²</a> ({sr ? "prodaja pakovanja 10,5 m²; ne računati kao pojedinačnu tablu" : "sold in 10.5 m² packs, not individual sheets"})</li>
      <li><a href="https://domisenterijeri.com/proizvod/stirodur-5cm-trajno-niska-cena" target="_blank" rel="noreferrer">Domis Enterijeri · XPS 50 mm 1250 × 600 mm · 632 RSD/m²</a> ({sr ? "proveriti minimalnu količinu" : "verify minimum quantity"})</li>
    </ul>
  </details>;
}
