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
