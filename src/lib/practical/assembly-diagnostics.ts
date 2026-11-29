import * as THREE from "three";
import {assemblyGroup,completeView,disposeGroup} from "@/lib/practical/assembly-scene";
import type {AssemblyPiece} from "@/lib/practical/panel-assembly";
export function assemblyDiagnostics(pieces:AssemblyPiece[],toleranceMm=1){
 const group=assemblyGroup(pieces,completeView);
 try{
  group.updateMatrixWorld(true);
  const rows=group.children.map(child=>({id:child.name,box:new THREE.Box3().setFromObject(child,true)}));
  const bounds=new THREE.Box3().setFromObject(group,true);
  const size=bounds.getSize(new THREE.Vector3()).multiplyScalar(1000);
  const possible:Array<{a:string;b:string;overlapMm:number[]}>=[];
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
    const a=rows[i],b=rows[j];
    const overlap=new THREE.Vector3().subVectors(a.box.max.clone().min(b.box.max),a.box.min.clone().max(b.box.min)).multiplyScalar(1000);
    if(overlap.x>toleranceMm&&overlap.y>toleranceMm&&overlap.z>toleranceMm)possible.push({a:a.id,b:b.id,overlapMm:overlap.toArray()});
  }
  return {sizeMm:size.toArray(),possible};
 }finally{disposeGroup(group);}
}
export async function meshExport(pieces:AssemblyPiece[],format:"obj"|"stl"){
 const group=assemblyGroup(pieces,completeView);
 try{
  // OBJ and STL have no reliable unit metadata. Export numeric coordinates in mm.
  group.scale.setScalar(1000);group.updateMatrixWorld(true);
  if(format==="obj"){const {OBJExporter}=await import("three/addons/exporters/OBJExporter.js");return "# Units: millimetres; visualization only\n"+new OBJExporter().parse(group);}
  const {STLExporter}=await import("three/addons/exporters/STLExporter.js");
  return new STLExporter().parse(group,{binary:false});
 }finally{disposeGroup(group);}
}
