"use client";
import type {AppLocale} from "@/i18n/routing";
import type {CompiledPracticalModel} from "@/lib/practical/compiler";

const csv = (value: string | number) => '"' + String(value).replace(/"/g, '""') + '"';
export function downloadCutCsv(filename: string, rows: Array<Array<string | number>>) {
  const content = "\uFEFF" + rows.map((row) => row.map(csv).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([content], {type: "text/csv;charset=utf-8"}));
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
export function CutOrder({compiled, locale}: {compiled: CompiledPracticalModel; locale: AppLocale}) {
  const sr = locale === "sr";
  return <div className="budget-panel">
    <h3>{sr ? "Nalog za sečenje kod dobavljača" : "Supplier cutting order"}</h3>
    <p>{sr ? "CSV sa količinama, debljinom, kosim ivicama, otvorima i identitetom plana. Dobavljač mora proveriti tolerancije, smer ploče, spojeve i da li može izvesti otvore. Nije CNC datoteka niti automatska porudžbina." : "CSV with quantities, thickness, sloped edges, openings and plan identity. Supplier must verify tolerances, grain, joinery and whether openings can be cut. Not a CNC file or automatic order."}</p>
    <button type="button" onClick={() => downloadCutCsv(`${compiled.model.slug}-${compiled.planFingerprint}-cut-order.csv`, [
      ["model","model_version","compiler_version","fingerprint","part_id","material","name","quantity","width_mm","height_mm","thickness_mm","shape","rear_height_mm","cutouts_json"],
      ...compiled.cutParts.map((p) => [compiled.model.slug,compiled.model.version,compiled.compilerVersion,compiled.planFingerprint,p.id,p.materialId,sr?p.nameSr:p.nameEn,p.quantity,p.widthMm,p.heightMm,p.thicknessMm,p.shape,p.trapezoidRearHeightMm ?? "",JSON.stringify(p.cutouts ?? [])])
    ])}>{sr ? "Preuzmi CSV nalog" : "Download CSV cutting order"}</button>
  </div>;
}
