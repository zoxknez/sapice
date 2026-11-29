import * as THREE from "three";
import type {PracticalCutPart} from "@/lib/practical/compiler";
import type {AssemblyPiece} from "@/lib/practical/panel-assembly";

export function partGeometry(part:PracticalCutPart){
  const w=part.widthMm/1000,h=part.heightMm/1000,rear=part.shape==="trapezoid"?(part.trapezoidRearHeightMm??part.heightMm)/1000:h;
  const shape=new THREE.Shape();
  shape.moveTo(0,0);shape.lineTo(w,0);shape.lineTo(w,rear);shape.lineTo(0,h);shape.closePath();
  for(const cut of part.cutouts??[]){
    const x=cut.xMm/1000,y=h-(cut.yMm+cut.heightMm)/1000,cw=cut.widthMm/1000,ch=cut.heightMm/1000;
    const r=Math.min(cut.radiusMm/1000,cw/2,ch/2);
    const minTop=Math.min(h+(rear-h)*x/w,h+(rear-h)*(x+cw)/w);
    if(x<0||y<0||x+cw>w||y+ch>minTop+1e-9)continue;
    const hole=new THREE.Path();
    hole.moveTo(x+r,y);hole.lineTo(x+cw-r,y);
    if(r)hole.absarc(x+cw-r,y+r,r,-Math.PI/2,0,false);
    hole.lineTo(x+cw,y+ch-r);
    if(r)hole.absarc(x+cw-r,y+ch-r,r,0,Math.PI/2,false);
    hole.lineTo(x+r,y+ch);
    if(r)hole.absarc(x+r,y+ch-r,r,Math.PI/2,Math.PI,false);
    hole.lineTo(x,y+r);
    if(r)hole.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5,false);
    hole.closePath();shape.holes.push(hole);
  }
  return new THREE.ExtrudeGeometry(shape,{depth:part.thicknessMm/1000,bevelEnabled:false,curveSegments:16});
}
export function partColor(part:PracticalCutPart){
  return part.materialId==="xps"?"#75a8ca":part.materialId==="eps"?"#e0e0df":part.materialId==="plywood-interior"?"#e8d8bb":"#bc9666";
}
export type ViewOptions={roof:boolean;insulation:boolean;lining:boolean;exploded:number};
export const completeView:ViewOptions={roof:true,insulation:true,lining:true,exploded:0};
function positionPiece(mesh:THREE.Object3D,piece:AssemblyPiece,options:ViewOptions){
  mesh.position.set(...piece.position);mesh.rotation.set(...piece.rotation);
  const delta=options.exploded;
  if(delta<=0)return;
  const id=piece.id;
  if(piece.roof)mesh.position.y+=delta*(piece.layer==="shell"?3:piece.layer==="insulation"?2:1);
  else if(id.endsWith("-left"))mesh.position.x-=delta;
  else if(id.endsWith("-right"))mesh.position.x+=delta;
  else if(id.endsWith("-front"))mesh.position.z+=delta;
  else if(id.endsWith("-rear"))mesh.position.z-=delta;
  else if(id.endsWith("-floor"))mesh.position.y-=delta;
}
function visiblePiece(piece:AssemblyPiece,options:ViewOptions){
  return !(piece.roof&&!options.roof||piece.layer==="insulation"&&!options.insulation||piece.layer==="lining"&&!options.lining);
}
/** Update an existing complete preview group without rebuilding mesh geometry.
 * Exporters still construct independent groups; hidden preview meshes never enter exports.
 */
export function updateAssemblyView(group:THREE.Group,pieces:AssemblyPiece[],options:ViewOptions,visibleIds:ReadonlySet<string>){
  const byId=new Map(pieces.map(p=>[p.id,p]));
  for(const mesh of group.children){
    const piece=byId.get(mesh.name);
    mesh.visible=!!piece&&visibleIds.has(mesh.name)&&visiblePiece(piece,options);
    if(piece)positionPiece(mesh,piece,options);
  }
}
export function assemblyGroup(pieces:AssemblyPiece[],options:ViewOptions){
  const group=new THREE.Group();
  try{
    for(const piece of pieces){
      if(!visiblePiece(piece,options))continue;
      const geometry=partGeometry(piece.part);
      let material:THREE.MeshStandardMaterial|undefined;
      try{
        material=new THREE.MeshStandardMaterial({color:partColor(piece.part),roughness:0.85});
        const mesh=new THREE.Mesh(geometry,material);
        mesh.name=piece.id;
        positionPiece(mesh,piece,options);
        mesh.userData={partId:piece.part.id,materialId:piece.part.materialId,layer:piece.layer,dimensionsMm:[piece.part.widthMm,piece.part.heightMm,piece.part.thicknessMm]};
        group.add(mesh);
      }catch(error){geometry.dispose();material?.dispose();throw error;}
    }
    return group;
  }catch(error){disposeGroup(group);throw error;}
}
export function disposeGroup(group:THREE.Object3D){
  group.traverse(obj=>{if(obj instanceof THREE.Mesh){obj.geometry.dispose();const materials=Array.isArray(obj.material)?obj.material:[obj.material];materials.forEach(m=>m.dispose());}});
}
