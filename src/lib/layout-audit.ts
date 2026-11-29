import type {PackedSheet,NestablePart} from "@/lib/nesting";
export type LayoutIssue={code:"MISSING_PART"|"DUPLICATE_PART"|"UNKNOWN_PART"|"INVALID_BOUNDS"|"OVERLAP"|"DIMENSION_MISMATCH";id:string};
/** Independent validation of packed rectangular envelopes; not a fabrication or grain check. */
export function auditLayout(parts:readonly NestablePart[],sheets:readonly PackedSheet[],kerfMm=3,marginMm=10):LayoutIssue[]{
 const expected=new Map<string,NestablePart>();
 for(const part of parts)for(let i=1;i<=part.quantity;i++)expected.set(part.id+"-"+i,part);
 const seen=new Set<string>(),issues:LayoutIssue[]=[];
 for(const sheet of sheets){
  for(const [i,p] of sheet.parts.entries()){
   const source=expected.get(p.partId);
   if(!source)issues.push({code:"UNKNOWN_PART",id:p.partId});
   else if(p.widthMm!==(p.rotated?source.heightMm:source.widthMm)||p.heightMm!==(p.rotated?source.widthMm:source.heightMm))issues.push({code:"DIMENSION_MISMATCH",id:p.partId});
   if(seen.has(p.partId))issues.push({code:"DUPLICATE_PART",id:p.partId});seen.add(p.partId);
   if(![sheet.widthMm,sheet.heightMm,p.x,p.y,p.widthMm,p.heightMm].every(Number.isFinite)||p.widthMm<=0||p.heightMm<=0||p.x<marginMm||p.y<marginMm||p.x+p.widthMm+kerfMm>sheet.widthMm-marginMm+1e-8||p.y+p.heightMm+kerfMm>sheet.heightMm-marginMm+1e-8)issues.push({code:"INVALID_BOUNDS",id:p.partId});
   for(const q of sheet.parts.slice(0,i)){
     if(p.x<q.x+q.widthMm+kerfMm-1e-8&&q.x<p.x+p.widthMm+kerfMm-1e-8&&p.y<q.y+q.heightMm+kerfMm-1e-8&&q.y<p.y+p.heightMm+kerfMm-1e-8)issues.push({code:"OVERLAP",id:p.partId+"/"+q.partId});
   }
  }
 }
 for(const id of expected.keys())if(!seen.has(id))issues.push({code:"MISSING_PART",id});
 return issues;
}
