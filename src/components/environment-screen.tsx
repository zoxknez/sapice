"use client";

import {useState} from "react";
import {condensationScreen, measuredAirChanges} from "@/lib/practical/environment";
import type {AppLocale} from "@/i18n/routing";

export function EnvironmentScreen({locale}: {locale: AppLocale}) {
  const sr = locale === "sr";
  const [values, setValues] = useState({air: "", rh: "", surface: "", flow: "", volume: ""});
  const value = (key: keyof typeof values) => values[key].trim() === "" ? NaN : Number(values[key]);
  const result = condensationScreen(value("air"), value("rh"), value("surface"));
  const ach = measuredAirChanges(value("flow"), value("volume"));
  const field = (key: keyof typeof values, label: string) => <label key={key}><span>{label}</span><input type="number" step="any" inputMode="decimal" value={values[key]} onChange={(e) => setValues((prev) => ({...prev, [key]: e.target.value}))} /></label>;
  const format = (n: number) => n.toLocaleString(sr ? "sr-RS" : "en", {maximumFractionDigits: 2});
  return <div className="budget-panel">
    <h3>{sr ? "Provera rizika površinske kondenzacije" : "Surface condensation screening"}</h3>
    <p>{sr ? "Koristite izmerene vrednosti vazduha i najhladnije unutrašnje površine. Samo 0–60 °C, RH iznad 0 do 100%; ne predviđa mraz, vlagu unutar zida, niti temperaturu u kućici." : "Use measured air and the coldest interior surface values. Only 0–60 °C, RH above 0 up to 100%; does not predict frost, interstitial moisture or shelter temperature."}</p>
    {field("air", sr ? "Unutrašnji vazduh (°C)" : "Indoor air (°C)")}
    {field("rh", sr ? "Relativna vlažnost (%)" : "Relative humidity (%)")}
    {field("surface", sr ? "Najhladnija površina (°C)" : "Coldest surface (°C)")}
    <div role="status">{result ? <>
      <p>{sr ? "Tačka rose" : "Dew point"}: {format(result.dewPointC)} °C · {sr ? "Razlika" : "Margin"}: {format(result.marginC)} °C</p>
      <strong>{result.status === "AT_OR_BELOW_DEW_POINT" ? (sr ? "Površina je na ili ispod tačke rose." : "Surface is at or below dew point.") : result.status === "NEAR_DEW_POINT" ? (sr ? "Mala rezerva (2 °C ili manje; plansko upozorenje)." : "Small margin (2 °C or less; planning warning).") : (sr ? "Izmerena površina je iznad tačke rose; rizik na drugim mestima nije isključen." : "Measured surface is above dew point; risk elsewhere is not excluded.")}</strong>
    </> : <p>{sr ? "Unesite sve validne vrednosti za rezultat." : "Enter all valid values to calculate."}</p>}</div>
    <h3>{sr ? "Izmena vazduha iz izmerenog protoka" : "Air changes from measured flow"}</h3>
    {field("flow", sr ? "Izmeren protok (m³/h)" : "Measured flow (m³/h)")}
    {field("volume", sr ? "Slobodna zapremina (m³)" : "Clear volume (m³)")}
    <p role="status">{ach === null ? (sr ? "Protok i zapremina nisu poznati." : "Flow and volume are unknown.") : `${format(ach)} h⁻¹ (ACH)`}</p>
    <p className="metric-disclaimer">{sr ? "ACH = protok / zapremina. Ne određuje potreban protok, dimenziju otvora niti bezbednu izmenu vazduha za životinje. Proverite vlagu, miris, kondenzaciju i promaju na mestu; ne zatvarajte ventilaciju ili ulaz." : "ACH = flow / volume. Does not prescribe a flow, opening size or safe ventilation rate for animals. Inspect moisture, odor, condensation and drafts on site; do not seal ventilation or entrances."}</p>
    <p><a className="standalone-link" href="https://www.npl.co.uk/resources/q-a/dew-point-and-relative-humidity" target="_blank" rel="noreferrer">NPL · Magnus</a> · <a href="https://www.gov.uk/government/publications/animal-activities-licensing-guidance-for-local-authorities/dog-kennel-boarding-licensing-statutory-guidance-for-local-authorities" target="_blank" rel="noreferrer">GOV.UK · ventilation</a></p>
  </div>;
}
