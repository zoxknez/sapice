"use client";
import dynamic from "next/dynamic";
import {useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import type {CompiledPracticalModel} from "@/lib/practical/compiler";

const Preview = dynamic(() => import("./practical-preview").then((mod) => mod.PracticalPreview), {ssr: false});
export function PracticalPreviewLauncher({compiled, locale}: {compiled: CompiledPracticalModel; locale: AppLocale}) {
  const [open, setOpen] = useState(false);
  const sr = locale === "sr";
  return <div className="budget-panel">
    <h3>{sr ? "Interaktivni 3D pregled" : "Interactive 3D preview"}</h3>
    <p>{sr ? "Pregled pojedinačnih delova, slojeva kompatibilnih kućica, rastavljeni prikaz, GLB i opcioni lokalni AR. Bez rama, okova i detalja spojeva; nije dokaz konstrukcione bezbednosti." : "Inspect individual parts, compatible layered assemblies, exploded view, GLB and optional local AR. Framing, hardware and joints are omitted; not evidence of structural safety."}</p>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? (sr ? "Zatvori 3D" : "Close 3D") : (sr ? "Otvori 3D" : "Open 3D")}</button>
    {open && <Preview compiled={compiled} locale={locale} />}
  </div>;
}
