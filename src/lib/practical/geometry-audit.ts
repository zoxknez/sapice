import type {CutGeometryLike} from "@/lib/cut-geometry";

export type AuditPart = CutGeometryLike & {id: string; quantity: number; thicknessMm: number};
export type GeometryIssue = {partId: string; code: "INVALID_DIMENSIONS" | "OUTSIDE_PANEL" | "OPENINGS_OVERLAP" | "DUPLICATE_ID"};

/** Bounding-box checks only. A trapezoid uses its actual sloping top edge.
 * Cutout coordinates are measured from the upper left of the part's bounding rectangle.
 * Does not certify joints, load capacity, or full 3D assembly collisions.
 */
export function auditCutParts(parts: readonly AuditPart[]): GeometryIssue[] {
  const issues: GeometryIssue[] = [];
  const ids = new Set<string>();
  for (const part of parts) {
    const fail = (code: GeometryIssue["code"]) => issues.push({partId: part.id, code});
    if (ids.has(part.id)) fail("DUPLICATE_ID");
    ids.add(part.id);
    const {widthMm: w, heightMm: h} = part;
    const rear = part.shape === "trapezoid" ? part.trapezoidRearHeightMm : h;
    if (![w,h,rear,part.thicknessMm,part.quantity].every((n) => typeof n === "number" && Number.isFinite(n) && n > 0) || !Number.isInteger(part.quantity) || rear === undefined) {
      fail("INVALID_DIMENSIONS"); continue;
    }
    // In the compiler the baseline is flat and y increases down from the front top.
    const topAt = (x: number) => (h - rear) * x / w;
    const openings = part.cutouts ?? [];
    for (let i = 0; i < openings.length; i++) {
      const a = openings[i];
      if (![a.xMm,a.yMm,a.widthMm,a.heightMm,a.radiusMm].every(Number.isFinite) || a.widthMm <= 0 || a.heightMm <= 0 || a.radiusMm < 0) {
        fail("INVALID_DIMENSIONS"); continue;
      }
      if (a.xMm < 0 || a.xMm+a.widthMm > w || a.yMm+a.heightMm > h || a.yMm < Math.max(topAt(a.xMm),topAt(a.xMm+a.widthMm))) fail("OUTSIDE_PANEL");
      for (const b of openings.slice(0,i)) {
        if (a.xMm < b.xMm+b.widthMm && b.xMm < a.xMm+a.widthMm && a.yMm < b.yMm+b.heightMm && b.yMm < a.yMm+a.heightMm) fail("OPENINGS_OVERLAP");
      }
    }
  }
  return issues;
}
