"use client";
import {useState} from "react";
import type {CompiledPracticalModel} from "@/lib/practical/compiler";
import type {AppLocale} from "@/i18n/routing";
import {emptyPriceProfile,parsePriceProfile,priceProfileStorageKey} from "@/lib/catalog/budget";
import {projectFiles,projectReport} from "@/lib/practical/project-package";
import {saveArchive} from "@/lib/local-archive-vault";
import {createStoredZip} from "@/lib/local-zip";
import {panelAssembly} from "@/lib/practical/panel-assembly";
export function ProjectPackage({compiled,locale}:{compiled:CompiledPracticalModel;locale:AppLocale}){
  const sr=locale==="sr";
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  function downloadPdf(){
    try{
      const blob=new Blob([projectReport(compiled,locale)],{type:"application/pdf"});
      const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="sapice-"+compiled.model.slug+"-"+compiled.planFingerprint+"-summary.pdf";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      setNotice(sr?"PDF pregled generisan.":"PDF summary generated.");
    }catch{setNotice(sr?"PDF nije generisan.":"PDF generation failed.");}
  }
  async function exportPackage(keepLocal=false){
    if(busy)return;
    setBusy(true);setNotice("");
    try{
      let profile=emptyPriceProfile;
      try{const raw=localStorage.getItem(priceProfileStorageKey);if(raw)profile=parsePriceProfile(JSON.parse(raw));}catch{/* no prices */}
      const files=projectFiles(compiled,locale,profile);
      const pieces=panelAssembly(compiled);
      let missingGlb=false;
      if(pieces){
        try{
          const [{assemblyGroup,completeView,disposeGroup},{GLTFExporter}]=await Promise.all([import("@/lib/practical/assembly-scene"),import("three/addons/exporters/GLTFExporter.js")]);
          const scene=assemblyGroup(pieces,completeView);
          try{
            scene.name=compiled.model.slug;scene.userData={fingerprint:compiled.planFingerprint,units:"m",scope:"panel-layer-visualization-only"};
            const data=await new GLTFExporter().parseAsync(scene,{binary:true});
            if(!(data instanceof ArrayBuffer))throw Error("Invalid GLB");
            files.push({name:"assembly.glb",data:new Uint8Array(data)});
          }finally{disposeGroup(scene);}
        }catch{missingGlb=true;}
      }
      files.push({name:"manifest.json",data:JSON.stringify({version:1,fingerprint:compiled.planFingerprint,glb:pieces?(missingGlb?"FAILED":"INCLUDED"):"NOT_SUPPORTED",files:files.map(f=>f.name)},null,2)});
      const zip=createStoredZip(files);
      const filename="sapice-"+compiled.model.slug+"-"+compiled.planFingerprint+"-"+locale+".zip";
      const blob=new Blob([zip],{type:"application/zip"});
      if(keepLocal){
        await saveArchive(compiled.model.slug+"-"+compiled.planFingerprint+"-"+locale,filename,locale,blob);
      }else{
        const url=URL.createObjectURL(blob);
        const a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      }
      setNotice(missingGlb?(sr?"Paket generisan bez GLB-a (izvoz nije uspeo).":"Package generated without GLB (export failed)."):(keepLocal?(sr?"Paket sačuvan u lokalnom arhivu.":"Package saved in local vault."):(sr?"Paket generisan.":"Package generated.")));
    }catch{setNotice(sr?"Paket nije generisan.":"Package generation failed.");}
    finally{setBusy(false);}
  }
  return <div className="budget-panel">
    <h3>{sr?"Kompletan paket projekta":"Complete project package"}</h3>
    <p>{sr?"ZIP sa lokalnim HTML uputstvom za štampu/PDF, materijalom, troškovima prema unetim cenama, kontrolnom listom, JSON nacrtom i dostupnim krojnim CSV/SVG/DXF i GLB datotekama. Geometrijski neispravni planovi nemaju krojni izvoz.":"ZIP with local printable HTML/PDF guide, materials, costs from entered quotes, inspection checklist, JSON plan and available cutting CSV/SVG/DXF and GLB files. Plans with geometry errors omit cutting exports."}</p>
    <button type="button" disabled={busy} onClick={()=>void exportPackage()}>{busy?(sr?"Generisanje…":"Generating…"):(sr?"Preuzmi paket (ZIP)":"Download package (ZIP)")}</button>
    <button type="button" disabled={busy} onClick={()=>void exportPackage(true)}>{sr?"Sačuvaj / zameni u lokalnom arhivu":"Save / replace in local vault"}</button>
    <button type="button" disabled={busy} onClick={downloadPdf}>{sr?"Preuzmi tekstualni PDF pregled":"Download text PDF summary"}</button>
    <p>{sr?"PDF koristi ASCII transliteraciju; HTML zadržava srpska slova i crteži ostaju zasebni.":"PDF uses ASCII transliteration; HTML preserves Serbian characters and drawings remain separate."}</p>
    <p><a href="/offline-vault.html">{sr?"Otvori lokalni arhiv":"Open local archive vault"}</a></p>
    <p role="status">{notice}</p>
  </div>;
}
