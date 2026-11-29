/** Minimal text-only PDF 1.4 using standard Courier, ASCII transliteration and
 * bounded pages. No embedded fonts, images, scripts, network or dependencies.
 * The Unicode HTML guide remains the authoritative printable version.
 */
export function asciiReport(text:string){
 return text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"dj").replace(/Đ/g,"Dj").replace(/[–—−]/g,"-").replace(/×/g,"x").replace(/°/g," deg ").replace(/²/g,"^2").replace(/³/g,"^3").replace(/[“”„]/g,'"').replace(/[‘’]/g,"'").replace(/…/g,"...").replace(/[^\x20-\x7e\n\r\t]/g,"?");
}
function wrap(text:string,width:number){
 const lines:string[]=[];
 for(const paragraph of asciiReport(text).replace(/\r\n?/g,"\n").split("\n")){
  let line="";
  for(const word of paragraph.trim().split(/\s+/).filter(Boolean)){
   if(line&&line.length+word.length+1>width){lines.push(line);line="";}
   let remainder=word;
   while(remainder.length>width){lines.push(remainder.slice(0,width));remainder=remainder.slice(width);}
   if(remainder)line+=(line?" ":"")+remainder;
  }
  lines.push(line);
 }
 return lines;
}
const literal=(s:string)=>"("+s.replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)")+")";
export function textPdf(title:string,paragraphs:readonly string[]):Uint8Array<ArrayBuffer>{
 if(title.length>500||paragraphs.length>5000||paragraphs.reduce((n,s)=>n+s.length,0)>500000)throw Error("Report too large");
 const lines=paragraphs.flatMap(p=>wrap(p,90));
 const pages=Array.from({length:Math.max(1,Math.ceil(lines.length/52))},(_,i)=>lines.slice(i*52,(i+1)*52));
 if(pages.length>200)throw Error("Too many pages");
 const objects:string[]=["<< /Type /Catalog /Pages 2 0 R >>","", "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>"];
 const refs:number[]=[];
 for(let i=0;i<pages.length;i++){
  const pageId=objects.length+1,streamId=pageId+1;
  refs.push(pageId);
  const text=["BT /F1 11 Tf 36 807 Td "+literal(asciiReport(title).replace(/[\r\n\t]/g," ").slice(0,78))+" Tj ET",
   "BT /F1 9 Tf 12 TL 36 783 Td",...pages[i].map((line,j)=>(j?"T* ":"")+literal(line)+" Tj"),"ET",
   "BT /F1 9 Tf 36 28 Td "+literal("Page "+(i+1)+" / "+pages.length)+" Tj ET"].join("\n")+"\n";
  objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents "+streamId+" 0 R >>","<< /Length "+text.length+" >>\nstream\n"+text+"endstream");
 }
 objects[1]="<< /Type /Pages /Count "+refs.length+" /Kids ["+refs.map(id=>id+" 0 R").join(" ")+"] >>";
 let pdf="%PDF-1.4\n";
 const offsets=[0];
 objects.forEach((o,i)=>{offsets.push(pdf.length);pdf+=(i+1)+" 0 obj\n"+o+"\nendobj\n";});
 const xref=pdf.length;
 pdf+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(v=>String(v).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
 return new TextEncoder().encode(pdf);
}
