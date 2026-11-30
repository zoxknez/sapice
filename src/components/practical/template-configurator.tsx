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
  const reference=useMemo(()=>compileTemplateVariant(model,model.params.family==="PANEL_BOX"?model.params.outer:input),[model,input]);
  const [required,setRequired]=useState({width:"",depth:"",height:""});
  const [notice,setNotice]=useState("");
  const params=model.params.family==="PANEL_BOX"?model.params:null;
  const insulationId=input.insulationMaterialId??params?.insulation?.materialId??"";
  const thickness=input.insulationThicknessMm??params?.insulation?.thicknessMm??0;
  function fitClearSpace(){
    if(!params||!outer)return;
    const values=Object.values(required).map(v=>v.trim()?Number(v):0);
    if(values.some(v=>!Number.isFinite(v)||v<0||v>3000)){setNotice(sr?"Neispravne mere.":"Invalid dimensions.");return;}
    const [w,d,h]=values;
    const ts=params.shell.thicknessMm,tl=params.lining?.thicknessMm??0;
    const layer=ts+thickness+tl;
    const extra=thickness-(params.insulation?.thicknessMm??0);
    const rear=Math.ceil(Math.max(outer.rearHeightMm,outer.rearHeightMm+extra*(Number(params.insulateFloor)+Number(params.insulateRoof)),h+2*ts+(params.insulateFloor?thickness+tl:0)+(params.insulateRoof?thickness+tl:0)));
    const depth=Math.ceil(Math.max(outer.depthMm,outer.depthMm+2*extra,d+2*layer));
    const width=Math.ceil(Math.max(outer.widthMm,outer.widthMm+2*extra,w+2*layer));
    const front=Math.ceil(Math.max(outer.frontHeightMm,rear+(outer.frontHeightMm-outer.rearHeightMm)*depth/outer.depthMm));
    const next={...input,widthMm:width,depthMm:depth,rearHeightMm:rear,frontHeightMm:front};
    const check=compileTemplateVariant(model,next);
    const inside=check.ok?check.plan.envelope.interior:null;
    if(!check.ok||!inside||inside.widthMm<w||inside.depthMm<d||inside.heightMm-(front-rear)/2<h){setNotice(sr?"Zahtev nije ostvariv unutar granica šablona; izaberite veći model ili drugu izolaciju.":"Requirements exceed template bounds; choose a larger model or different insulation.");return;}
    setInput(next);setNotice(sr?"Predlog izračunat. Proverite ulaz i prostor za životinju.":"Dimensions proposed. Verify entrance and animal space.");
  }
  const draftKey="sapice:variant:v1:"+model.slug;
  function saveDraft(){
    if(!result.ok)return;
    try{localStorage.setItem(draftKey,JSON.stringify({version:1,baseVersion:model.version,compilerVersion:result.plan.compilerVersion,fingerprint:result.plan.planFingerprint,input}));setNotice(sr?"Nacrt sačuvan lokalno.":"Draft saved locally.");}
    catch{setNotice(sr?"Čuvanje nije uspelo.":"Saving failed.");}
  }
  function loadDraft(){
    try{
      const raw=localStorage.getItem(draftKey);if(!raw)throw Error("missing");
      const data=JSON.parse(raw);
      if(data.version!==1||data.baseVersion!==model.version||!data.input||typeof data.input!=="object")throw Error("invalid");
      const checked=compileTemplateVariant(model,data.input);
      if(!checked.ok||checked.plan.compilerVersion!==data.compilerVersion||checked.plan.planFingerprint!==data.fingerprint)throw Error("stale");
      setInput(data.input);setNotice(sr?"Nacrt učitan.":"Draft loaded.");
    }catch{setNotice(sr?"Nema kompatibilnog sačuvanog nacrta.":"No compatible saved draft.");}
  }
  if (!outer) return null;
  return <div className="budget-layout">
    <section className="budget-panel">
      <h3>{sr?"Dimenzije varijante":"Variant dimensions"} (mm)</h3>
      {dims.map(([key,nameSr,nameEn])=>{const bounds=variantBounds(outer[key]);return <label key={key}>
        <span>{sr?nameSr:nameEn} ({bounds.min}–{bounds.max})</span>
        <input type="number" min={bounds.min} max={bounds.max} step={1} value={input[key] || ""} onChange={e=>setInput(prev=>({...prev,[key]:Number(e.target.value)}))}/>
      </label>;})}
      {params?.insulation&&["eps","xps"].includes(params.insulation.materialId)&&<>
        <label><span>{sr?"Vrsta izolacije":"Insulation material"}</span><select value={insulationId} onChange={e=>setInput(prev=>({...prev,insulationMaterialId:e.target.value}))}>{["eps","xps"].map(id=><option key={id} value={id}>{materialLibrary[id][sr?"nameSr":"nameEn"]}</option>)}</select></label>
        <label><span>{sr?"Debljina izolacije (mm)":"Insulation thickness (mm)"}</span><select value={thickness} onChange={e=>setInput(prev=>({...prev,insulationThicknessMm:Number(e.target.value)}))}>{[...new Set([params.insulation.thicknessMm,...(materialLibrary[insulationId]?.typicalThicknessesMm??[]).filter(t=>t<=100)])].sort((a,b)=>a-b).map(t=><option key={t} value={t}>{t}</option>)}</select></label>
      </>}
      <details><summary>{sr?"Predloži mere prema potrebnom slobodnom prostoru":"Suggest dimensions from required clear space"}</summary>
        <p>{sr?"Unesite već utvrđene minimalne unutrašnje mere (ne same mere tela životinje). Ulaz ostaje nepromenjen.":"Enter already determined minimum internal dimensions (not raw animal body measurements). Entrance remains unchanged."}</p>
        {([["width","Širina","Width"],["depth","Dubina","Depth"],["height","Visina pozadi","Rear height"]] as const).map(([key,ss,ee])=><label key={key}><span>{sr?ss:ee} (mm)</span><input type="number" min={0} value={required[key]} onChange={e=>setRequired(old=>({...old,[key]:e.target.value}))}/></label>)}
        <button type="button" onClick={fitClearSpace}>{sr?"Izračunaj predlog":"Calculate proposal"}</button>
      </details>
      <button type="button" disabled={!result.ok} onClick={saveDraft}>{sr?"Sačuvaj lokalni nacrt":"Save local draft"}</button>
      <button type="button" onClick={loadDraft}>{sr?"Učitaj nacrt":"Load draft"}</button>
      <p role="status">{notice}</p>
      <button type="button" onClick={()=>setInput({...outer})}>{sr?"Vrati mere šablona":"Reset template dimensions"}</button>
      <p className="field-help">{sr?"Mere mogu da rastu najviše 10%; EPS/XPS varijante moraju sačuvati toplotni otpor sloja i slobodan prostor. Školjka, obloga, komore, otvori i minimalni nagib krova ostaju fiksni. Granice su softversko ograničenje, ne konstruktivni standard.":"Dimensions can increase up to 10%; EPS/XPS options must preserve layer resistance and clear space. Shell, lining, chambers, openings and minimum roof slope stay fixed. Bounds are a software constraint, not a structural standard."}</p>
    </section>
    <section aria-live="polite">
      {!result.ok ? <div role="status"><h3>{sr?"Varijanta nije prošla proveru":"Variant did not pass screening"}</h3><ul>{result.errors.map((error,i)=><li key={i}>{error}</li>)}</ul></div> : <>
        <h3>{sr?"Radni nacrt - nije odobren za izradu":"Working draft - not approved for construction"}</h3>
        <p><code>{result.plan.planFingerprint}</code> · {result.plan.compilerVersion}</p>
        <p>{sr?"Proračun je ponovljiv; ovo nije potvrda nosivosti, bezbednosti ili dobrobiti životinje. Proveriti sve spojeve, ventilaciju i ulaz.":"The calculation is reproducible; this does not establish structural capacity, safety or animal welfare. Review every joint, ventilation and entrance."}</p>
        {reference.ok&&<table><thead><tr><th>{sr?"Poređenje":"Comparison"}</th><th>{sr?"Osnovni model":"Original"}</th><th>{sr?"Varijanta":"Variant"}</th></tr></thead><tbody>
          {(["widthMm","depthMm","heightMm"] as const).map(k=><tr key={k}><th>{k} (mm)</th><td>{reference.plan.envelope.interior?.[k]??"—"}</td><td>{result.plan.envelope.interior?.[k]??"—"}</td></tr>)}
          {(["wall","floor","roof"] as const).map(k=><tr key={k}><th>U · {k} (W/m²K)</th><td>{reference.plan.thermal.assemblies.find(a=>a.kind===k)?.uValueWm2K??"—"}</td><td>{result.plan.thermal.assemblies.find(a=>a.kind===k)?.uValueWm2K??"—"}</td></tr>)}
        </tbody></table>}
        <PracticalDrawing compiled={result.plan} locale={locale}/>
        <PracticalPreviewLauncher key={result.plan.planFingerprint} compiled={result.plan} locale={locale}/>
        <h3>{sr?"Materijal prema nacrtu":"Draft bill of materials"}</h3>
        <ul className="bom-basis">{result.plan.bom.map(line=><li key={line.id}><strong>{sr?materialLibrary[line.materialId].nameSr:materialLibrary[line.materialId].nameEn}</strong><span>{line.quantity} {unitLabel(line.unit,locale)}</span><small>{sr?line.noteSr:line.noteEn}</small></li>)}</ul>
        <h3>{sr?"Krojna lista i dokumentacija":"Cut list and documentation"}</h3>
        <p>{sr?"Izvoz je za pregled majstora; nije CNC program. Segmenti izolacije zahtevaju dodatno oblikovanje prema napomenama.":"Export is for workshop review, not CNC. Insulation segments require further shaping according to the notes."}</p>
        <CutOrder compiled={result.plan} locale={locale}/>
        <button type="button" onClick={()=>download(result.plan.planFingerprint+"-draft.json",JSON.stringify({status:"UNREVIEWED_DRAFT",baseSlug:result.baseSlug,plan:result.plan},null,2),"application/json")}>{sr?"Preuzmi JSON nacrt":"Download draft JSON"}</button>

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
