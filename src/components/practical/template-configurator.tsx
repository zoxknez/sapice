"use client";

import {useState, useMemo} from "react";
import {compileTemplateVariant, variantBounds, type VariantInput} from "@/lib/practical/configurator";
import type {PracticalModel} from "@/lib/practical/domain";
import type {AppLocale} from "@/i18n/routing";
import {PracticalDrawing} from "@/components/practical/practical-drawing";
import {PracticalPreviewLauncher} from "@/components/practical/practical-preview-launcher";
import {CutOrder} from "@/components/practical/cut-order";
import {materialLibrary} from "@/data/material-library";
import {unitLabel} from "@/components/catalog/units";
import {partSvg} from "@/lib/practical/part-export";

function download(name:string, content:string, mime:string) {
  const url=URL.createObjectURL(new Blob([content],{type:mime}));
  const anchor=document.createElement("a"); anchor.href=url; anchor.download=name;
  document.body.append(anchor); anchor.click(); anchor.remove(); window.setTimeout(()=>URL.revokeObjectURL(url),0);
}
const dims = [["widthMm","Širina","Width"],["depthMm","Dubina","Depth"],["frontHeightMm","Visina napred","Front height"],["rearHeightMm","Visina pozadi","Rear height"]] as const;

function VariantEditor({model,locale}:{model:PracticalModel;locale:AppLocale}) {
  const sr=locale==="sr";
  const outer=model.params.family==="PANEL_BOX"?model.params.outer:null;
  const [input,setInput]=useState<VariantInput>(outer ?? {widthMm:0,depthMm:0,frontHeightMm:0,rearHeightMm:0});
  const result=useMemo(()=>compileTemplateVariant(model,input),[model,input]);
  if (!outer) return null;
  return <div className="budget-layout">
    <section className="budget-panel">
      <h3>{sr?"Dimenzije varijante":"Variant dimensions"} (mm)</h3>
      {dims.map(([key,nameSr,nameEn])=>{const bounds=variantBounds(outer[key]);return <label key={key}>
        <span>{sr?nameSr:nameEn} ({bounds.min}–{bounds.max})</span>
        <input type="number" min={bounds.min} max={bounds.max} step={1} value={input[key] || ""} onChange={e=>setInput(prev=>({...prev,[key]:Number(e.target.value)}))}/>
      </label>;})}
      <button type="button" onClick={()=>setInput({...outer})}>{sr?"Vrati mere šablona":"Reset template dimensions"}</button>
      <p className="field-help">{sr?"Mere mogu da rastu najviše 10%; smanjivanje, promena slojeva, komora, otvora ili smanjenje pada krova nisu dozvoljeni. Granice su softversko ograničenje, ne konstruktivni standard.":"Dimensions can increase up to 10%; shrinking, changing layers, chambers, openings or reducing the roof fall is not allowed. Bounds are a software constraint, not a structural standard."}</p>
    </section>
    <section aria-live="polite">
      {!result.ok ? <div role="status"><h3>{sr?"Varijanta nije prošla proveru":"Variant did not pass screening"}</h3><ul>{result.errors.map((error,i)=><li key={i}>{error}</li>)}</ul></div> : <>
        <h3>{sr?"Radni nacrt - nije odobren za izradu":"Working draft - not approved for construction"}</h3>
        <p><code>{result.plan.planFingerprint}</code> · {result.plan.compilerVersion}</p>
        <p>{sr?"Proračun je ponovljiv; ovo nije potvrda nosivosti, bezbednosti ili dobrobiti životinje. Proveriti sve spojeve, ventilaciju i ulaz.":"The calculation is reproducible; this does not establish structural capacity, safety or animal welfare. Review every joint, ventilation and entrance."}</p>
        <PracticalDrawing compiled={result.plan} locale={locale}/>
        <PracticalPreviewLauncher key={result.plan.planFingerprint} compiled={result.plan} locale={locale}/>
        <h3>{sr?"Materijal prema nacrtu":"Draft bill of materials"}</h3>
        <ul className="bom-basis">{result.plan.bom.map(line=><li key={line.id}><strong>{sr?materialLibrary[line.materialId].nameSr:materialLibrary[line.materialId].nameEn}</strong><span>{line.quantity} {unitLabel(line.unit,locale)}</span><small>{sr?line.noteSr:line.noteEn}</small></li>)}</ul>
        <h3>{sr?"Krojna lista i dokumentacija":"Cut list and documentation"}</h3>
        <p>{sr?"Izvoz je za pregled majstora; nije CNC program. Segmenti izolacije zahtevaju dodatno oblikovanje prema napomenama.":"Export is for workshop review, not CNC. Insulation segments require further shaping according to the notes."}</p>
        <CutOrder compiled={result.plan} locale={locale}/>
        <button type="button" onClick={()=>download(result.plan.planFingerprint+"-draft.json",JSON.stringify({status:"UNREVIEWED_DRAFT",baseSlug:result.baseSlug,plan:result.plan},null,2),"application/json")}>{sr?"Preuzmi JSON nacrt":"Download draft JSON"}</button>
        <details><summary>{sr?"SVG obrisi delova (mm)":"SVG part outlines (mm)"}</summary><ul>{result.plan.cutParts.map(part=><li key={part.id}><span>{sr?part.nameSr:part.nameEn} · {part.widthMm} × {part.heightMm} × {part.thicknessMm} mm · {part.quantity}×</span>{" "}<button type="button" onClick={()=>{const svg=partSvg(part);if(svg)download(result.plan.planFingerprint+"-"+part.id+".svg",svg,"image/svg+xml");}}>{sr?"SVG":"SVG"}</button></li>)}</ul></details>
      </>}
    </section>
  </div>;
}
export function TemplateConfigurator({models,locale}:{models:PracticalModel[];locale:AppLocale}) {
  const sr=locale==="sr";
  const [slug,setSlug]=useState(models[0]?.slug??"");
  const selected=models.find(model=>model.slug===slug);
  return <section className="section-inline" id="template-configurator">
    <span className="kicker">{sr?"Parametarski nacrti":"Parametric drafts"}</span>
    <h2>{sr?"Prilagodi postojeći šablon":"Adapt an existing template"}</h2>
    <p>{sr?"Izaberite referentni model sa jednom komorom. Varijanta nije novi model u javnom katalogu i nema fizičku validaciju.":"Select a single-chamber reference model. The variant is not a new public catalog model and has no physical validation."}</p>
    <label><span>{sr?"Referentni model":"Reference model"}</span><select value={slug} onChange={e=>setSlug(e.target.value)}>{models.map(model=><option key={model.slug} value={model.slug}>{model.translations[locale].name}</option>)}</select></label>
    {selected&&<VariantEditor key={selected.slug} model={selected} locale={locale}/>}
  </section>;
}
