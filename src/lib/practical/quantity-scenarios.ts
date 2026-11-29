import type {CompiledPracticalModel} from "@/lib/practical/compiler";
import {cutGeometryAreaMm2} from "@/lib/cut-geometry";
/** Volumes of specified panel contours and listed timber only; excludes all unmodelled items. */
export function materialVolumes(plan:CompiledPracticalModel){
  const values=new Map<string,number>();
  for(const p of plan.designParts){
    const v=cutGeometryAreaMm2(p)*p.thicknessMm*p.quantity/1e9;
    values.set(p.materialId,(values.get(p.materialId)??0)+v);
  }
  for(const p of plan.linearParts){
    const v=p.lengthMm*p.profileMm[0]*p.profileMm[1]*p.quantity/1e9;
    values.set(p.materialId,(values.get(p.materialId)??0)+v);
  }
  return [...values].map(([materialId,volumeM3])=>({materialId,volumeM3}));
}
export function quantityMass(volumes:readonly {materialId:string;volumeM3:number}[],densities:Readonly<Record<string,number>>){
  const lines=volumes.map(v=>({...v,kg:Number.isFinite(densities[v.materialId])&&densities[v.materialId]>0&&densities[v.materialId]<=30000?densities[v.materialId]*v.volumeM3:null}));
  return {lines,knownKg:lines.reduce((n,l)=>n+(l.kg??0),0),unknown:lines.filter(l=>l.kg===null).length};
}
/** Steady-state sensitivity only: independently supplied signed linear/point bridges.
 * Solar absorption is exterior absorbed power, not heat entering the shelter.
 */
export function envelopeScenario(p:{areaM2:number;uWm2K:number;bridgeLengthM:number;psiWmK:number;pointWk:number;deltaC:number;irradianceWm2:number;sunlitM2:number;absorptivity:number}){
  if(!Object.values(p).every(Number.isFinite)||p.areaM2<=0||p.areaM2>1000||p.uWm2K<0||p.uWm2K>100||p.bridgeLengthM<0||p.bridgeLengthM>1000||Math.abs(p.psiWmK)>100||Math.abs(p.pointWk)>1000||Math.abs(p.deltaC)>100||p.irradianceWm2<0||p.irradianceWm2>2000||p.sunlitM2<0||p.sunlitM2>p.areaM2||p.absorptivity<0||p.absorptivity>1)return null;
  const planeWk=p.areaM2*p.uWm2K,bridgeWk=p.bridgeLengthM*p.psiWmK+p.pointWk,totalWk=planeWk+bridgeWk;
  if(totalWk<0)return null;
  return {planeWk,bridgeWk,totalWk,transmissionW:totalWk*p.deltaC,absorbedSolarW:p.irradianceWm2*p.sunlitM2*p.absorptivity};
}
