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
    <p>{sr ? "Pregled pojedinačnih delova iz kompajlera i sastavljenog spoljnog omotača za kućice od ploča. Bez rama, izolacije i okova u sastavljenom prikazu; nije dokaz konstrukcione bezbednosti. Kontejneri bez krojne liste imaju samo nominalni omotač." : "Inspect compiler parts and the assembled outer shell of panel boxes. The assembly omits framing, insulation and hardware; not evidence of structural safety. Containers without cut lists show a nominal envelope."}</p>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? (sr ? "Zatvori 3D" : "Close 3D") : (sr ? "Otvori 3D" : "Open 3D")}</button>
    {open && <Preview compiled={compiled} locale={locale} />}
  </div>;
}
