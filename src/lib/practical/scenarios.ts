/**
 * Transparent arithmetic for independently specified inputs, not structural or
 * animal-welfare certification. Reference: Eurocode JRC actions / national parameters,
 * and EnergyPlus engineering reference zone heat balance (one-node simplification).
 */
export function appliedLoads(widthM:number,depthM:number,projectedWallM2:number,snowKpa:number,netWindKpa:number) {
  if (![widthM,depthM,projectedWallM2,snowKpa,netWindKpa].every(Number.isFinite)||widthM<=0||depthM<=0||projectedWallM2<=0||snowKpa<0||netWindKpa<0)return null;
  const roofPlanM2=widthM*depthM,snowForceKn=snowKpa*roofPlanM2,windForceKn=netWindKpa*projectedWallM2;
  if(roofPlanM2<=0||![roofPlanM2,snowForceKn,windForceKn].every(Number.isFinite))return null;
  return {roofPlanM2,snowForceKn,windForceKn};
}

export type Hour = {outsideC:number; netGainW:number};
/** Constant-input analytic solution per hour: C dT/dt = H(Tout-T)+Q.
 * H is independently supplied total conductance including ventilation/bridges; C is
 * independently supplied effective capacitance. No automatic animal heat assumptions.
 */
export function thermalScenario(initialC:number,conductanceWk:number,capacityJk:number,hours:readonly Hour[]) {
  if(![initialC,conductanceWk,capacityJk].every(Number.isFinite)||conductanceWk<=0||conductanceWk>1e5||capacityJk<1||capacityJk>1e10||hours.length!==24||initialC< -60||initialC>80)return null;
  if(hours.some(h=>!Number.isFinite(h.outsideC)||!Number.isFinite(h.netGainW)||h.outsideC< -60||h.outsideC>80||Math.abs(h.netGainW)>10000))return null;
  // Stable analytic update even when H*dt/C is too small for 1-exp(-x).
  const dtOverC=3600/capacityJk,x=conductanceWk*dtOverC;
  const fraction=-Math.expm1(-x),gainFactor=dtOverC*(x===0?1:fraction/x);
  const result=[initialC];
  for(const hour of hours){
    const previous=result[result.length-1];
    const next=previous+(hour.outsideC-previous)*fraction+hour.netGainW*gainFactor;
    if(!Number.isFinite(next)||next< -273.15||next>300)return null;
    result.push(next);
  }
  return result;
}
