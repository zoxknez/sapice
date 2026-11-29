import type {AuditPart} from "@/lib/practical/geometry-audit";
import {auditCutParts} from "@/lib/practical/geometry-audit";

/** One SVG per part, 1 user unit = 1 mm; rounded cutouts use the compiler radius.
 * Not machine-ready. Outer outline and openings are separate contours.
 */
export function partSvg(part: AuditPart): string | null {
  if (auditCutParts([part]).length) return null;
  const w=part.widthMm,h=part.heightMm;
  const rear=part.shape==="trapezoid" ? part.trapezoidRearHeightMm! : h;
  const top=h-rear;
  const margin=5;
  const contours=[`<path d="M0 0 L${w} ${top} L${w} ${h} L0 ${h} Z"/>`];
  for (const c of part.cutouts ?? []) {
    const r=Math.min(c.radiusMm,c.widthMm/2,c.heightMm/2);
    contours.push(`<rect x="${c.xMm}" y="${c.yMm}" width="${c.widthMm}" height="${c.heightMm}" rx="${r}" ry="${r}"/>`);
  }
  const minY=Math.min(0,top)-margin;
  const height=Math.max(h,rear)+2*margin;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w+2*margin}mm" height="${height}mm" viewBox="${-margin} ${minY} ${w+2*margin} ${height}">
<g fill="none" stroke="#000" stroke-width="0.25">${contours.join("")}</g>
</svg>`;
}


/** ASCII DXF R2000, 2D part contours in millimetres. Not toolpaths or a CNC file.
 * Rounded holes use exact quarter-circle bulges, not sampled approximations.
 * Reject edge-touching cutouts because they are not independent closed holes.
 */
export function partDxf(part: AuditPart): string | null {
  if (auditCutParts([part]).length) return null;
  const w=part.widthMm,h=part.heightMm;
  const rear=part.shape==="trapezoid" ? part.trapezoidRearHeightMm! : h;
  const top=h-rear;
  for(const c of part.cutouts??[]){
    const edge=Math.max(top*c.xMm/w,top*(c.xMm+c.widthMm)/w);
    if(c.xMm<=0||c.xMm+c.widthMm>=w||c.yMm<=edge||c.yMm+c.heightMm>=h)return null;
  }
  type Vertex=[number,number,number?];
  const lines:Array<string|number>=[0,"SECTION",2,"HEADER",9,"$ACADVER",1,"AC1015",9,"$INSUNITS",70,4,0,"ENDSEC",0,"SECTION",2,"ENTITIES"];
  const poly=(vertices:Vertex[])=>{
    // SVG/compiler y increases down; DXF y increases up.
    // Remove zero-length straight edges when the corner radius consumes half a side.
    const cleaned=vertices.filter((v,i)=>{const next=vertices[(i+1)%vertices.length];return v[0]!==next[0]||v[1]!==next[1]||!!v[2];});
    lines.push(0,"LWPOLYLINE",100,"AcDbEntity",8,"0",100,"AcDbPolyline",90,cleaned.length,70,1);
    for(const [x,y,bulge] of cleaned)lines.push(10,x,20,h-y,42,bulge??0);
  };
  poly([[0,0],[w,top],[w,h],[0,h]]);
  const b=-(Math.SQRT2-1);
  for(const c of part.cutouts??[]){
    const x=c.xMm,y=c.yMm,x2=x+c.widthMm,y2=y+c.heightMm;
    const r=Math.min(c.radiusMm,c.widthMm/2,c.heightMm/2);
    if(r===0)poly([[x,y],[x2,y],[x2,y2],[x,y2]]);
    else poly([[x+r,y],[x2-r,y,b],[x2,y+r],[x2,y2-r,b],[x2-r,y2],[x+r,y2,b],[x,y2-r],[x,y+r,b]]);
  }
  lines.push(0,"ENDSEC",0,"EOF");
  return lines.join("\r\n")+"\r\n";
}
