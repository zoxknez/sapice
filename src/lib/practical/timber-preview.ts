import type {CompiledPracticalModel} from "@/lib/practical/compiler";
import type {Vec3} from "@/lib/practical/panel-assembly";
export type TimberPreview={id:string;sourceId:string;size:Vec3;center:Vec3};
/** Known timber blank dimensions from compiler, with explicitly schematic placements.
 * No notches, screw coordinates, load path, joinery or structural approval.
 * Never used by canonical panel assembly, GLB, OBJ, STL or collision diagnostics.
 */
export function timberPreview(plan:CompiledPracticalModel):TimberPreview[]{
 const p=plan.model.params;
 if(p.family!=="PANEL_BOX"||plan.geometryIssues.length||plan.invariantViolations.length)return [];
 const W=p.outer.widthMm/1000,D=p.outer.depthMm/1000,t=p.shell.thicknessMm/1000,y=p.hasFloor?t:0;
 const parts:TimberPreview[]=[];
 const add=(sourceId:string,expected:number,axis:"vertical"|"depth",positions:(size:Vec3)=>Vec3[])=>{
  const source=plan.linearParts.find(x=>x.id===sourceId);
  if(!source||source.quantity!==expected)return;
  const [a,b]=source.profileMm.map(x=>x/1000),l=source.lengthMm/1000;
  if(![a,b,l].every(v=>Number.isFinite(v)&&v>0))return;
  const size:Vec3=axis==="vertical"?[a,l,b]:[a,b,l];
  const points=positions(size);
  if(points.length!==expected||points.some(v=>!v.every(Number.isFinite)))return;
  points.forEach((center,i)=>parts.push({id:sourceId+"-"+(i+1),sourceId,size,center}));
 };
 add("corner-batten-front",2,"vertical",([a,l,b])=>W>2*(t+a)&&D>2*(t+b)?[-1,1].map(x=>[x*(W/2-t-a/2),y+l/2,D/2-t-b/2]):[]);
 add("corner-batten-rear",2,"vertical",([a,l,b])=>W>2*(t+a)&&D>2*(t+b)?[-1,1].map(x=>[x*(W/2-t-a/2),y+l/2,-D/2+t+b/2]):[]);
 if(p.hasFloor){
  add("raise-batten",2,"depth",([a,b])=>W>2*a?[-1,1].map(x=>[x*(W/2-a/2),-b/2,0]):[]);
  add("raise-leg",4,"vertical",([a,l,b])=>W>2*a&&D>2*b?[-1,1].flatMap(x=>[-1,1].map(z=>[x*(W/2-a/2),-l/2,z*(D/2-b/2)] as Vec3)):[]);
 }
 return parts;
}
