"use client";
import {useState} from "react";
import type {CatalogEntry} from "@/lib/catalog/entries";
import type {AppLocale} from "@/i18n/routing";
import {saveArchive} from "@/lib/local-archive-vault";
import {createStoredZip,type ArchiveFile} from "@/lib/local-zip";
import {emptyPriceProfile} from "@/lib/catalog/budget";
const htmlEscape=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function OfflineLibrary({locale,entries}:{locale:AppLocale;entries:CatalogEntry[]}){
  const sr=locale==="sr";
  const [busy,setBusy]=useState(false),[progress,setProgress]=useState(""),[notice,setNotice]=useState("");
  async function download(keepLocal=false){
    if(busy)return;
    setBusy(true);setNotice("");setProgress("");
    try{
      const [{practicalModels},{compilePracticalModel},{projectFiles}]=await Promise.all([import("@/data/practical-models"),import("@/lib/practical/compiler"),import("@/lib/practical/project-package")]);
      const files:ArchiveFile[]=[{name:"catalog.json",data:JSON.stringify({version:1,entries},null,2)}];
      const included=new Map<string,string>();
      for(let i=0;i<practicalModels.length;i++){
        const model=practicalModels[i],compiled=compilePracticalModel(model);
        const entry=entries.find(e=>e.slug===model.slug);
        if(!entry||entry.planFingerprint!==compiled.planFingerprint)throw Error("Catalog mismatch");
        const packageName="plans/"+model.slug+"-"+compiled.planFingerprint+".zip";
        files.push({name:packageName,data:createStoredZip(projectFiles(compiled,locale,emptyPriceProfile))});
        included.set(model.slug,packageName);
        setProgress((i+1)+"/"+practicalModels.length);
        await new Promise<void>(resolve=>window.setTimeout(resolve,0));
      }
      const title=sr?"Šapice - offline biblioteka":"Šapice - offline library";
      const info=sr?"Sadrži sažetke svih modela i zasebne tehničke pakete praktičnih planova. Raspakujte i pojedinačni ZIP pa otvorite guide.html. Inženjerski modeli imaju samo sažetak; GLB, interaktivni kalkulatori i cene nisu deo ovog offline paketa.":"Includes all model summaries and individual technical packages for practical plans. Extract each ZIP, then open guide.html. Engineered models have summaries only; GLB, interactive calculators and prices are not included.";
      const list=entries.map(e=>"<li><strong>"+htmlEscape(sr?e.nameSr:e.nameEn)+"</strong> · "+htmlEscape(e.designClass)+" · "+htmlEscape(e.planFingerprint)+" · "+(included.has(e.slug)?'<a href="'+htmlEscape(included.get(e.slug)!)+'">ZIP</a>':sr?"Sažetak u catalog.json":"Summary in catalog.json")+"</li>").join("");
      files.push({name:"index.html",data:'<!doctype html><html lang="'+(sr?"sr-Latn":"en")+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+htmlEscape(title)+'</title><style>body{font:16px system-ui,sans-serif;max-width:900px;margin:30px auto;padding:16px}li{margin:12px 0}</style><h1>'+htmlEscape(title)+'</h1><p>'+htmlEscape(info)+'</p><ul>'+list+'</ul></html>'});
      const zip=createStoredZip(files);
      const filename="sapice-offline-"+locale+".zip";
      const blob=new Blob([zip],{type:"application/zip"});
      if(keepLocal){await saveArchive("library-"+locale,filename,locale,blob);}
      else{const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}
      setNotice(keepLocal?(sr?"Biblioteka sačuvana u lokalnom arhivu.":"Library saved in local vault."):(sr?"Offline biblioteka generisana. Raspakujte arhivu i otvorite index.html.":"Offline library generated. Extract the archive and open index.html."));
    }catch{setNotice(sr?"Biblioteka nije generisana (ograničenje memorije, nedostupni resursi ili neusklađen katalog).":"Library generation failed (memory, unavailable assets or catalog mismatch).");}
    finally{setBusy(false);}
  }
  return <section className="section-inline" id="offline-library"><h2>{sr?"Prenosiva offline biblioteka":"Portable offline library"}</h2>
   <p>{sr?"Jedna lokalno generisana arhiva sa sažecima svih modela, uputstvima i dostupnim tehničkim datotekama praktičnih planova. Ne zahteva aplikaciju za čitanje dokumentacije. Nije potpuna offline instalacija; prvi pristup može zahtevati mrežu za učitavanje koda.":"One locally generated archive with all model summaries, guides and available practical-plan files. No app needed to read documentation. Not a full offline installation; first use may need network to load code."}</p>
   <button type="button" disabled={busy} onClick={()=>void download()}>{busy?(sr?"Generisanje":"Generating")+" "+progress:(sr?"Preuzmi offline biblioteku (ZIP)":"Download offline library (ZIP)")}</button><button type="button" disabled={busy} onClick={()=>void download(true)}>{sr?"Sačuvaj / zameni biblioteku lokalno":"Save / replace local library"}</button><p><a className="standalone-link" href="/offline-vault.html">{sr?"Otvori lokalni arhiv":"Open local archive vault"}</a></p><p role="status">{notice}</p>
  </section>;
}
