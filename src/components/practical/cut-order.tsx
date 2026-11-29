"use client";
import {MassEstimate} from "@/components/practical/mass-estimate";
import {StockOptimizer} from "@/components/practical/stock-optimizer";
import {ProjectPackage} from "@/components/practical/project-package";
import {partSvg, partDxf} from "@/lib/practical/part-export";
import {auditCutParts} from "@/lib/practical/geometry-audit";
import type {AppLocale} from "@/i18n/routing";
import type {CompiledPracticalModel} from "@/lib/practical/compiler";

// User-entered supplier names must not become spreadsheet formulas.
const csv = (value: string | number) => '"' + (typeof value === "string" && /^[\s]*[=+\-@]/.test(value) ? "'" + value : String(value)).replace(/"/g, '""') + '"';
export function downloadCutCsv(filename: string, rows: Array<Array<string | number>>) {
  const content = "\uFEFF" + rows.map((row) => row.map(csv).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([content], {type: "text/csv;charset=utf-8"}));
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
export function CutOrder({compiled, locale}: {compiled: CompiledPracticalModel; locale: AppLocale}) {
  const sr = locale === "sr";
  const issues = [...compiled.geometryIssues, ...auditCutParts(compiled.cutParts)];
  const blocked = issues.length > 0 || compiled.invariantViolations.length > 0;
  return <div className="budget-panel">
    <h3>{sr ? "Nalog za sečenje kod dobavljača" : "Supplier cutting order"}</h3>
    <p>{sr ? "CSV sa količinama, debljinom, kosim ivicama, otvorima i identitetom plana. Dobavljač mora proveriti tolerancije, smer ploče, spojeve i da li može izvesti otvore. Nije CNC datoteka niti automatska porudžbina." : "CSV with quantities, thickness, sloped edges, openings and plan identity. Supplier must verify tolerances, grain, joinery and whether openings can be cut. Not a CNC file or automatic order."}</p>
    <button type="button" disabled={blocked} onClick={() => downloadCutCsv(`${compiled.model.slug}-${compiled.planFingerprint}-cut-order.csv`, [
      ["model","model_version","compiler_version","fingerprint","part_id","material","name","quantity","width_mm","height_mm","thickness_mm","shape","rear_height_mm","cutouts_json","notes_sr","notes_en"],
      ...compiled.cutParts.map((p) => [compiled.model.slug,compiled.model.version,compiled.compilerVersion,compiled.planFingerprint,p.id,p.materialId,sr?p.nameSr:p.nameEn,p.quantity,p.widthMm,p.heightMm,p.thicknessMm,p.shape,p.trapezoidRearHeightMm ?? "",JSON.stringify(p.cutouts ?? []),p.notesSr ?? "",p.notesEn ?? ""])
    ])}>{sr ? "Preuzmi CSV nalog" : "Download CSV cutting order"}</button>
    {blocked && <p role="alert">{sr ? "Otkriveni problemi geometrije; CSV je blokiran do provere." : "Geometry issues detected; CSV is blocked pending review."} {[...new Set([...issues.map((x)=>x.partId+":"+x.code),...compiled.invariantViolations])].join(", ")}</p>}
    <details><summary>{sr?"SVG i DXF obrisi pojedinačnih delova":"SVG and DXF individual part outlines"}</summary>
      <p>{sr?"Razmera je u mm. Segmenti izolacije predstavljaju pravougaone blankove; pregledati napomene. DXF je 2D nacrt u mm; otvori koji dodiruju ivicu se ne izvoze u DXF. Nije CNC program.":"Scale in mm. Insulation segments are rectangular blanks; check notes. DXF is a 2D drawing in mm; openings touching an edge are not exported to DXF. Not a CNC program."}</p>
      <ul>{compiled.cutParts.map(part=><li key={part.id}><button type="button" disabled={blocked} onClick={()=>{
        const svg=partSvg(part);if(!svg)return;
        const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));
        const a=document.createElement("a");a.href=url;a.download=compiled.planFingerprint+"-"+part.id+".svg";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),0);
      }}>{sr?part.nameSr:part.nameEn} · {part.id} (SVG)</button>{" "}<button type="button" disabled={blocked || partDxf(part)===null} onClick={()=>{
        const dxf=partDxf(part);if(!dxf)return;
        const url=URL.createObjectURL(new Blob([dxf],{type:"application/dxf"}));
        const a=document.createElement("a");a.href=url;a.download=compiled.planFingerprint+"-"+part.id+".dxf";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),0);
      }}>DXF</button></li>)}</ul>
    </details>
    <StockOptimizer compiled={compiled} locale={locale}/>
    <MassEstimate compiled={compiled} locale={locale}/>
    <ProjectPackage compiled={compiled} locale={locale}/>
  </div>;
}
