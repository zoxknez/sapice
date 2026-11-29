import type {CompiledPracticalModel,PracticalCutPart} from "@/lib/practical/compiler";
export type Vec3=[number,number,number];
export type AssemblyPiece={id:string;part:PracticalCutPart;layer:"shell"|"insulation"|"lining"|"divider";roof:boolean;position:Vec3;rotation:Vec3};
/** Compiler-coordinate visualization, metres, Y up, front +Z.
 * Unsegmented foam outlines are design intent, not instructions for cutting.
 * Frame, hardware, joints, roof covering and supports are not represented.
 */
export function panelAssembly(compiled:CompiledPracticalModel):AssemblyPiece[]|null{
  const p=compiled.model.params;
  if(p.family!=="PANEL_BOX"||compiled.geometryIssues.length||compiled.invariantViolations.length||p.secondaryOpening)return null;
  const W=p.outer.widthMm/1000,D=p.outer.depthMm/1000,Hf=p.outer.frontHeightMm/1000,Hr=p.outer.rearHeightMm/1000;
  const ts=p.shell.thicknessMm/1000,ti=(p.insulation?.thicknessMm??0)/1000,tl=(p.lining?.thicknessMm??0)/1000;
  const base=p.hasFloor?ts:0,fi=p.hasFloor&&p.insulateFloor?ti:0,fl=p.hasFloor&&p.insulateFloor?tl:0;
  const slope=Math.atan2(Hf-Hr,D);
  const result:AssemblyPiece[]=[];
  const add=(partId:string,layer:AssemblyPiece["layer"],position:Vec3,rotation:Vec3=[0,0,0],roof=false,suffix="")=>{
    const part=compiled.designParts.find(x=>x.id===partId);
    if(part)result.push({id:partId+suffix,part,layer,position,rotation,roof});
  };
  const floor=(id:string,layer:AssemblyPiece["layer"],y:number)=>{
    const part=compiled.designParts.find(x=>x.id===id);
    if(part)add(id,layer,[-part.widthMm/2000,y,part.heightMm/2000],[-Math.PI/2,0,0]);
  };
  const walls=(prefix:string,layer:AssemblyPiece["layer"],inset:number,t:number,y:number)=>{
    const front=compiled.designParts.find(x=>x.id===prefix+"-front");
    const rear=compiled.designParts.find(x=>x.id===prefix+"-rear");
    const side=compiled.designParts.find(x=>x.id===prefix+"-side");
    if(front)add(front.id,layer,[-front.widthMm/2000,y,D/2-inset-t]);
    if(rear)add(rear.id,layer,[-rear.widthMm/2000,y,-D/2+inset]);
    if(side){
      add(side.id,layer,[-W/2+inset,y,side.widthMm/2000],[0,Math.PI/2,0],false,"-left");
      add(side.id,layer,[W/2-inset-t,y,side.widthMm/2000],[0,Math.PI/2,0],false,"-right");
    }
  };
  const roof=(id:string,layer:AssemblyPiece["layer"],offset:number)=>{
    const part=compiled.designParts.find(x=>x.id===id);
    if(!part)return;
    const run=part.heightMm/1000*Math.cos(slope);
    const z=-run/2;
    const y=(Hf+Hr)/2+z*Math.tan(slope)-offset;
    add(id,layer,[-part.widthMm/2000,y,z],[Math.PI/2-slope,0,0],true);
  };
  floor("shell-floor","shell",0);
  walls("shell","shell",0,ts,base);
  roof("shell-roof","shell",0);
  floor("ins-floor","insulation",base);
  walls("ins","insulation",ts,ti,base+fi+fl);
  roof("ins-roof","insulation",ts/Math.cos(slope));
  floor("lin-floor","lining",base+fi);
  walls("lin","lining",ts+ti,tl,base+fi+fl);
  roof("lin-roof","lining",(ts+(p.insulateRoof?ti:0))/Math.cos(slope));
  const divider=compiled.designParts.find(x=>x.id==="divider");
  if(divider){
    const clear=W-2*(ts+ti+tl);
    const chamber=(clear-(p.chambers-1)*ts)/p.chambers;
    for(let i=1;i<p.chambers;i++)add("divider","divider",[-clear/2+i*chamber+(i-1)*ts,base+fi+fl,divider.widthMm/2000],[0,Math.PI/2,0],false,"-"+i);
  }
  return result.length?result:null;
}
