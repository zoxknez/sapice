/** Idealized static arithmetic for user-supplied inputs only.
 * Rectangular prismatic beam, simply supported, uniform line load, linear elastic.
 * Not a connection, plate, buckling, structural capacity or shelter safety check.
 */
export function beamScenario(p:{spanMm:number;widthMm:number;heightMm:number;elasticModulusMpa:number;lineLoadNmm:number}){
  if(!Object.values(p).every(Number.isFinite)||p.spanMm<=0||p.spanMm>10000||p.widthMm<=0||p.heightMm<=0||p.widthMm>1000||p.heightMm>1000||p.elasticModulusMpa<=0||p.elasticModulusMpa>300000||p.lineLoadNmm<0||p.lineLoadNmm>10000)return null;
  const L=p.spanMm,b=p.widthMm,h=p.heightMm,E=p.elasticModulusMpa,q=p.lineLoadNmm;
  const inertiaMm4=b*h**3/12,sectionMm3=b*h**2/6;
  const bendingMomentNmm=q*L**2/8;
  const deflectionMm=5*q*L**4/(384*E*inertiaMm4);
  const bendingStressMpa=bendingMomentNmm/sectionMm3;
  const supportReactionN=q*L/2;
  if(inertiaMm4<=0||sectionMm3<=0||![inertiaMm4,sectionMm3,bendingMomentNmm,deflectionMm,bendingStressMpa,supportReactionN].every(Number.isFinite))return null;
  return {inertiaMm4,sectionMm3,bendingMomentNmm,deflectionMm,bendingStressMpa,supportReactionN};
}
/** Static moments about a nominated edge, not a load combination or anchorage design.
 * Inputs are independently determined forces and perpendicular lever arms.
 */
export function momentScenario(p:{weightN:number;weightArmM:number;lateralN:number;lateralArmM:number;upliftN:number;upliftArmM:number}){
  if(!Object.values(p).every(n=>Number.isFinite(n)&&n>=0&&n<=1e6))return null;
  const restoringNm=p.weightN*p.weightArmM,overturningNm=p.lateralN*p.lateralArmM+p.upliftN*p.upliftArmM;
  return {restoringNm,overturningNm,netNm:restoringNm-overturningNm};
}
