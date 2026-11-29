/** Pareto frontier for the selected objectives. Every objective is minimized.
 * Missing/invalid values are excluded, never filled with zero. Equal vectors remain tied.
 */
export type ObjectiveRow={id:string;values:readonly (number|null)[]};
export function paretoFrontier(rows:readonly ObjectiveRow[],dimensions:number){
  if(!Number.isInteger(dimensions)||dimensions<1||dimensions>8||rows.length>500)return {frontier:[] as string[],excluded:rows.map(r=>r.id)};
  const valid=rows.filter(r=>r.values.length===dimensions&&r.values.every(v=>typeof v==="number"&&Number.isFinite(v)));
  const dominates=(a:ObjectiveRow,b:ObjectiveRow)=>a.values.every((v,i)=>v!<=b.values[i]!)&&a.values.some((v,i)=>v!<b.values[i]!);
  return {frontier:valid.filter(row=>!valid.some(other=>other!==row&&dominates(other,row))).map(r=>r.id),excluded:rows.filter(r=>!valid.includes(r)).map(r=>r.id)};
}
