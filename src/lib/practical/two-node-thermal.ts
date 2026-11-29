/** Two-node RC heat-balance scenario. Backward Euler at 60 s or 30 s.
 * Independently specified conductances/capacitances, no animal heat or safety defaults.
 * Air exchanges heat with outside and mass; mass exchanges heat with outside.
 */
export type ThermalNodeInputs={airInitialC:number;massInitialC:number;airCapacityJk:number;massCapacityJk:number;airOutsideWk:number;airMassWk:number;massOutsideWk:number};
export type ThermalNodeHour={outsideC:number;airGainW:number;massGainW:number;additionalAirOutsideWk?:number};
export type ThermalPoint={hour:number;airC:number;massC:number};
export function twoNodeScenario(p:ThermalNodeInputs,hours:readonly ThermalNodeHour[],stepSeconds:30|60=60):ThermalPoint[]|null{
  const initial=[p.airInitialC,p.massInitialC];
  const caps=[p.airCapacityJk,p.massCapacityJk],conductances=[p.airOutsideWk,p.airMassWk,p.massOutsideWk];
  if(!initial.every(x=>Number.isFinite(x)&&x>=-60&&x<=80)||!caps.every(x=>Number.isFinite(x)&&x>=1&&x<=1e10)||
     !conductances.every(x=>Number.isFinite(x)&&x>=0&&x<=1e5)||p.airMassWk<=0||p.airOutsideWk+p.massOutsideWk<=0||
     ![24,168].includes(hours.length)||(stepSeconds!==30&&stepSeconds!==60)||
     hours.some(h=>(h.additionalAirOutsideWk!==undefined&&(!Number.isFinite(h.additionalAirOutsideWk)||h.additionalAirOutsideWk<0||h.additionalAirOutsideWk>1e5))||!Number.isFinite(h.outsideC)||h.outsideC< -60||h.outsideC>80||![h.airGainW,h.massGainW].every(x=>Number.isFinite(x)&&Math.abs(x)<=10000)))return null;
  const ca=p.airCapacityJk/stepSeconds,cm=p.massCapacityJk/stepSeconds;
  const b=p.airMassWk,d=cm+p.massOutsideWk+p.airMassWk;
  let air=p.airInitialC,mass=p.massInitialC;
  const result=[{hour:0,airC:air,massC:mass}];
  for(const [index,h] of hours.entries()){
    const outsideConductance=p.airOutsideWk+(h.additionalAirOutsideWk??0);
    const a=ca+outsideConductance+b;
    // Expand the determinant to avoid subtracting nearly equal large values.
    const airDiagonal=ca+outsideConductance,massDiagonal=cm+p.massOutsideWk;
    const determinant=airDiagonal*massDiagonal+b*(airDiagonal+massDiagonal);
    if(!Number.isFinite(determinant)||determinant<=0)return null;
    for(let i=0;i<3600/stepSeconds;i++){
      const rhsAir=ca*air+outsideConductance*h.outsideC+h.airGainW;
      const rhsMass=cm*mass+p.massOutsideWk*h.outsideC+h.massGainW;
      const nextAir=(d*rhsAir+b*rhsMass)/determinant;
      const nextMass=(b*rhsAir+a*rhsMass)/determinant;
      if(![nextAir,nextMass].every(x=>Number.isFinite(x)&&x>=-273.15&&x<=300))return null;
      air=nextAir;mass=nextMass;
    }
    result.push({hour:index+1,airC:air,massC:mass});
  }
  return result;
}
