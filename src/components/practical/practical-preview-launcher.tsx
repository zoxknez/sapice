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
    <h3>{sr ? "Interaktivni 3D pregled delova" : "Interactive 3D parts preview"}</h3>
    <p>{sr ? "Pregled oblika i dimenzija pojedinačnih delova iz kompajlera; nije sastavljeni model niti dokaz konstrukcione bezbednosti. Za kontejnere bez krojne liste prikazuje se samo nominalni omotač." : "Inspect the compiler's individual part shapes and dimensions; not an assembled model or proof of structural safety. Containers without cut lists show only a nominal envelope."}</p>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? (sr ? "Zatvori 3D" : "Close 3D") : (sr ? "Otvori 3D" : "Open 3D")}</button>
    {open && <Preview compiled={compiled} locale={locale} />}
  </div>;
}
