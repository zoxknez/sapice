export type Box={widthMm:number;depthMm:number;heightMm:number};
export type CargoInput={cargo:Box;opening:Pick<Box,"widthMm"|"heightMm">;item:Box;count:number;gapMm:number;allowRotation:boolean;itemMassKg:number|null;availablePayloadKg:number|null};
export type CargoPlacement={xMm:number;yMm:number;widthMm:number;depthMm:number;rotated:boolean};
/** Conservative uniform grid, one layer, upright boxes, no stacking. Door dimensions
 * are only a necessary geometric screen, not a check of manoeuvring or loading path.
 */
export function cargoScenario(p:CargoInput){
 const valid=(b:Box)=>[b.widthMm,b.depthMm,b.heightMm].every(n=>Number.isFinite(n)&&n>=1&&n<=20000);
 if(![p.cargo,p.item].every(valid)||![p.opening.widthMm,p.opening.heightMm].every(n=>Number.isFinite(n)&&n>=1&&n<=20000)||!Number.isInteger(p.count)||p.count<1||p.count>1000||!Number.isFinite(p.gapMm)||p.gapMm<0||p.gapMm>500||![p.itemMassKg,p.availablePayloadKg].every(n=>n===null||Number.isFinite(n)&&n>=0&&n<=1e6)||(p.itemMassKg!==null&&p.itemMassKg<0.001))return null;
 const options=[{w:p.item.widthMm,d:p.item.depthMm,rotated:false},...(p.allowRotation?[{w:p.item.depthMm,d:p.item.widthMm,rotated:true}]:[])];
 const fits=options.map(o=>{
  const doorFits=o.w<=p.opening.widthMm&&p.item.heightMm<=p.opening.heightMm&&p.item.heightMm<=p.cargo.heightMm;
  const cols=doorFits?Math.max(0,Math.floor((p.cargo.widthMm-p.gapMm)/(o.w+p.gapMm))):0;
  const rows=doorFits?Math.max(0,Math.floor((p.cargo.depthMm-p.gapMm)/(o.d+p.gapMm))):0;
  return {...o,cols,rows,capacity:cols*rows};
 }).sort((a,b)=>b.capacity-a.capacity||Number(a.rotated)-Number(b.rotated));
 const selected=fits[0];
 const weightCapacity=p.itemMassKg!==null&&p.availablePayloadKg!==null?Math.floor(p.availablePayloadKg/p.itemMassKg):null;
 const perTrip=Math.min(p.count,selected.capacity,weightCapacity??Infinity);
 const placements:CargoPlacement[]=Array.from({length:perTrip},(_,i)=>({xMm:p.gapMm+(i%selected.cols)*(selected.w+p.gapMm),yMm:p.gapMm+Math.floor(i/selected.cols)*(selected.d+p.gapMm),widthMm:selected.w,depthMm:selected.d,rotated:selected.rotated}));
 return {geometryCapacity:selected.capacity,weightCapacity,perTrip,trips:perTrip>0?Math.ceil(p.count/perTrip):null,placements,weightKnown:weightCapacity!==null};
}
