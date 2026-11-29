import type {CompiledPracticalModel} from "@/lib/practical/compiler";
import type {AppLocale} from "@/i18n/routing";
import {textPdf} from "@/lib/text-pdf";
import {partSvg,partDxf} from "@/lib/practical/part-export";
import {auditLayout} from "@/lib/layout-audit";
import {auditCutParts} from "@/lib/practical/geometry-audit";
import {materialLibrary} from "@/data/material-library";
import {inspectionFrequencyLabel} from "@/lib/practical/inspection";
import type {PriceProfile} from "@/lib/catalog/budget";
import type {ArchiveFile} from "@/lib/local-zip";

export function safeCsv(rows:readonly (readonly (string|number)[])[]){
  return "\uFEFF"+rows.map(row=>row.map(v=>'"'+(typeof v==="string"&&/^\s*[=+@-]/.test(v)?"'"+v:String(v)).replace(/"/g,'""')+'"').join(";")).join("\r\n");
}
const escape=(s:unknown)=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const table=(head:string[],rows:(string|number)[][])=>"<table><thead><tr>"+head.map(v=>"<th>"+escape(v)+"</th>").join("")+"</tr></thead><tbody>"+rows.map(row=>"<tr>"+row.map(v=>"<td>"+escape(v)+"</td>").join("")+"</tr>").join("")+"</tbody></table>";
function cuttingBlocked(plan:CompiledPracticalModel){return plan.geometryIssues.length>0||plan.invariantViolations.length>0||auditCutParts(plan.cutParts).length>0||plan.nesting.some(g=>auditLayout(plan.cutParts.filter(p=>p.materialId===g.materialId&&p.thicknessMm===g.thicknessMm),g.sheets).length>0);}
export function projectReport(plan:CompiledPracticalModel,locale:AppLocale){
 const sr=locale==="sr",e=plan.envelope,blocked=cuttingBlocked(plan);
 const title=plan.model.translations[locale].name;
 const rows=[
   title,
   sr?"Tekstualni radni pregled (ASCII transliteracija). Potpuna uputstva sa izvornim znacima: guide.html. Crtezi su zasebne datoteke.":"Text-only working summary (ASCII transliteration). Full Unicode guide: guide.html. Drawings are separate files.",
   sr?"Nije sertifikat konstrukcije, dobrobiti zivotinje ili CNC program. Proveriti mere, materijal, spojeve i uslove na terenu.":"Not structural or welfare certification or CNC instructions. Verify dimensions, materials, joints and site conditions.",
   "Model: "+plan.model.slug+" | "+plan.model.version,
   "Compiler: "+plan.compilerVersion+" | Fingerprint: "+plan.planFingerprint,
   (sr?"Nominalne mere (mm): ":"Nominal dimensions (mm): ")+[e.widthMm,e.depthMm,e.heightMm].join(" x "),
   "",sr?"MATERIJALI":"MATERIALS",
   ...plan.bom.map(l=>(materialLibrary[l.materialId]?.[sr?"nameSr":"nameEn"]??l.materialId)+" | "+l.quantity+" "+l.unit+" | "+(sr?l.noteSr:l.noteEn)),
   "",sr?"KORACI IZRADE":"BUILD STEPS",
   ...plan.steps.flatMap((step,i)=>[(i+1)+". "+(sr?step.titleSr:step.titleEn),sr?step.detailSr:step.detailEn,""]),
   sr?"PREGLEDI":"INSPECTION",
   ...plan.inspection.map(p=>inspectionFrequencyLabel[p.frequency][locale]+": "+(sr?p.sr:p.en)),
   "",sr?"KROJNI PREGLED":"CUT SUMMARY",
   ...(blocked?[sr?"Blokirano zbog dijagnostike geometrije ili rasporeda.":"Blocked by geometry or layout diagnostics."]:plan.cutParts.map(p=>p.id+" | "+p.quantity+" x "+[p.widthMm,p.heightMm,p.thicknessMm].join(" x ")+" mm | "+p.materialId+" | "+p.shape)),
   sr?"Za otvore, kose ivice, koordinatni raspored i napomene koristite kompletan paket; ovaj pregled nije nalog za sečenje.":"For openings, slopes, coordinates and notes use the complete package; this summary is not a cutting order."
 ];
 return textPdf("Sapice | "+title,rows);
}
export function projectFiles(plan:CompiledPracticalModel,locale:AppLocale,profile:PriceProfile):ArchiveFile[]{
  const sr=locale==="sr";
  const title=plan.model.translations[locale].name;
  const blocked=cuttingBlocked(plan);
  const notice=sr?"Radni paket za pregled. Nije sertifikat konstrukcije, dobrobiti životinje niti CNC program. Proveriti materijal, mere, spojeve, ventilaciju i uslove na terenu.":"Working package for review. Not structural or welfare certification or CNC instructions. Verify materials, dimensions, joints, ventilation and site conditions.";
  const identity=[plan.model.slug,plan.model.version,plan.compilerVersion,plan.planFingerprint];
  const materialRows=plan.bom.map(line=>{
    const label=materialLibrary[line.materialId]?.[sr?"nameSr":"nameEn"]??line.materialId;
    return [line.id,label,line.quantity,line.unit,line.basis,sr?line.noteSr:line.noteEn];
  });
  const priceRows=plan.bom.map(line=>{
    const key=line.unit==="SHEET"&&line.id.startsWith("sheets-")?line.materialId+":"+line.id.slice(("sheets-"+line.materialId+"-").length)+":SHEET":line.materialId+":"+line.unit;
    const price=profile.prices[key];
    const known=typeof price==="number"&&Number.isFinite(price)&&price>=0;
    return [line.id,key,line.quantity,line.unit,profile.currency,known?price:"UNKNOWN",known?Math.round(line.quantity*price*100)/100:"UNKNOWN"];
  });
  const cutRows=plan.cutParts.map(p=>[p.id,p.materialId,p.quantity,p.widthMm,p.heightMm,p.thicknessMm,p.shape,p.trapezoidRearHeightMm??"",JSON.stringify(p.cutouts??[]),sr?p.notesSr??"":p.notesEn??""]);
  const linearRows=plan.linearParts.map(p=>[p.id,p.materialId,p.profileMm.join("x"),p.lengthMm,p.quantity]);
  const checks=plan.inspection.map(p=>[inspectionFrequencyLabel[p.frequency][locale],sr?p.sr:p.en]);
  const files:ArchiveFile[]=[
    {name:"README.txt",data:[title,notice,identity.join(" | "),blocked?"GEOMETRY CHECK FAILED: cutting exports omitted.":"Cutting files are planning documents, not production approval.","Open guide.html locally and use Print / Save as PDF. Prices are user quotes; UNKNOWN is not zero."].join("\n")},
    {name:"project.json",data:JSON.stringify({version:1,status:"WORKING_PACKAGE",blocked,plan},null,2)},
    {name:"materials.csv",data:safeCsv([["id","material","quantity","unit","basis","notes"],...materialRows])},
    {name:"cost-estimate.csv",data:safeCsv([["id","price_key","quantity","unit","currency","unit_price","line_cost"],...priceRows])},
    {name:"guide-summary.pdf",data:projectReport(plan,locale)},
    {name:"inspection.csv",data:safeCsv([["frequency","check"],...checks])}
  ];
  const e=plan.envelope;
  const html='<!doctype html><html lang="'+(sr?"sr-Latn":"en")+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+escape(title)+'</title><style>body{font:16px system-ui,sans-serif;max-width:900px;margin:32px auto;padding:16px;color:#222}h1,h2{break-after:avoid}table{border-collapse:collapse;width:100%;font-size:12px}td,th{border:1px solid #bbb;padding:7px;text-align:left;overflow-wrap:anywhere}tr{break-inside:avoid}li{margin:10px 0}@media print{body{margin:0;padding:0}button{display:none}}</style><h1>'+escape(title)+'</h1><p>'+escape(notice)+'</p><p>'+escape(identity.join(" | "))+'</p><p>'+escape([e.widthMm,e.depthMm,e.heightMm].join(" × ")+" mm")+'</p><p>'+escape(blocked?(sr?"GEOMETRIJA NIJE PROŠLA PROVERU":"GEOMETRY CHECK FAILED"):"")+'</p><button onclick="window.print()">'+(sr?"Štampaj / sačuvaj PDF":"Print / save PDF")+'</button><h2>'+(sr?"Materijali":"Materials")+'</h2>'+table(["ID","Material","Qty","Unit","Basis","Notes"],materialRows)+'<h2>'+(sr?"Koraci izrade":"Build steps")+'</h2><ol>'+plan.steps.map(step=>"<li><strong>"+escape(sr?step.titleSr:step.titleEn)+"</strong><p>"+escape(sr?step.detailSr:step.detailEn)+"</p></li>").join("")+'</ol><h2>'+(sr?"Pregledi":"Inspection")+'</h2>'+table(["Frequency","Check"],checks)+'<h2>'+(sr?"Krojna lista":"Cut list")+'</h2>'+(blocked?"<p>Blocked.</p>":table(["ID","Material","Qty","W mm","H mm","T mm","Shape","Rear mm","Openings","Notes"],cutRows))+'</html>';
  files.push({name:"guide.html",data:html});
  if(!blocked){
    files.push({name:"cut-list.csv",data:safeCsv([["id","material","quantity","width_mm","height_mm","thickness_mm","shape","rear_height_mm","cutouts","notes"],...cutRows])});
    files.push({name:"linear-parts.csv",data:safeCsv([["id","material","profile_mm","length_mm","quantity"],...linearRows])});
    files.push({name:"sheet-layout.csv",data:safeCsv([["material","thickness_mm","sheet","part","x_mm","y_mm","width_mm","height_mm","rotated"],...plan.nesting.flatMap(g=>g.sheets.flatMap(s=>s.parts.map(p=>[g.materialId,g.thicknessMm,s.index+1,p.partId,p.x,p.y,p.widthMm,p.heightMm,String(p.rotated)])))])});
    plan.cutParts.forEach((part,index)=>{
      const svg=partSvg(part),dxf=partDxf(part);
      const key=String(index+1).padStart(3,"0")+"-"+part.id.replace(/[^a-zA-Z0-9_-]/g,"_");
      if(svg)files.push({name:"parts/"+key+".svg",data:svg});
      if(dxf)files.push({name:"parts/"+key+".dxf",data:dxf});
    });
  }
  return files;
}
