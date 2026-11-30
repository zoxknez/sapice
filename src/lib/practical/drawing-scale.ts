/** One common scale for front, side and plan. Reserve space below the plan for dimensions. */
export function practicalDrawingScale(e:{widthMm:number;depthMm:number;frontHeightMm:number;rearHeightMm:number;groundClearanceMm:number}){
 return Math.min(300/Math.max(e.widthMm,e.depthMm),220/(Math.max(e.frontHeightMm,e.rearHeightMm)+e.groundClearanceMm),220/e.depthMm,.32);
}
