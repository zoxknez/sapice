/**
 * Transparent arithmetic for independently specified inputs, not structural or
 * animal-welfare certification. Reference: Eurocode JRC actions / national parameters,
 * and EnergyPlus engineering reference zone heat balance (one-node simplification).
 */
export function appliedLoads(widthM:number,depthM:number,projectedWallM2:number,snowKpa:number,netWindKpa:number) {
  if (![widthM,depthM,projectedWallM2,snowKpa,netWindKpa].every(Number.isFinite)||widthM<=0||depthM<=0||projectedWallM2<=0||snowKpa<0||netWindKpa<0)return null;
  return {roofPlanM2:widthM*depthM,snowForceKn:snowKpa*widthM*depthM,windForceKn:netWindKpa*projectedWallM2};
}

export type Hour = {outsideC:number; netGainW:number};
/** Constant-input analytic solution per hour: C dT/dt = H(Tout-T)+Q.
 * H is independently supplied total conductance including ventilation/bridges; C is
 * independently supplied effective capacitance. No automatic animal heat assumptions.
 */
export function thermalScenario(initialC:number,conductanceWk:number,capacityJk:number,hours:readonly Hour[]) {
  if(![initialC,conductanceWk,capacityJk].every(Number.isFinite)||conductanceWk<=0||capacityJk<=0||hours.length!==24||initialC< -60||initialC>80)return null;
  if(hours.some(h=>!Number.isFinite(h.outsideC)||!Number.isFinite(h.netGainW)||h.outsideC< -60||h.outsideC>80||Math.abs(h.netGainW)>10000))return null;
  const result=[initialC];
  for(const hour of hours){
    const equilibrium=hour.outsideC+hour.netGainW/conductanceWk;
    const next=equilibrium+(result[result.length-1]-equilibrium)*Math.exp(-conductanceWk*3600/capacityJk);
    if(!Number.isFinite(next))return null;
    result.push(next);
  }
  return result;
}
