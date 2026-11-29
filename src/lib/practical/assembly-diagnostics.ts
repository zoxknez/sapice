import * as THREE from "three";
import {OBB} from "three/addons/math/OBB.js";
import {assemblyGroup,completeView,disposeGroup} from "@/lib/practical/assembly-scene";
import type {AssemblyPiece} from "@/lib/practical/panel-assembly";
export function assemblyDiagnostics(pieces:AssemblyPiece[],toleranceMm=1){
 const group=assemblyGroup(pieces,completeView);
 try{
  group.updateMatrixWorld(true);
  const rows=group.children.filter((child):child is THREE.Mesh=>child instanceof THREE.Mesh).map(child=>{
    child.geometry.computeBoundingBox();
    const local=child.geometry.boundingBox!;
    const box=new THREE.Box3().setFromObject(child,true);
    // Use the actual mesh transform and local rectangular bounds. Shrink by half
    // the requested tolerance per side so mere touching is not a candidate.
    const half=local.getSize(new THREE.Vector3()).multiplyScalar(.5);
    half.set(Math.max(0,half.x-toleranceMm/2000),Math.max(0,half.y-toleranceMm/2000),Math.max(0,half.z-toleranceMm/2000));
    // OBB.applyMatrix4 translates center but does not rotate a nonzero local center.
    const center=local.getCenter(new THREE.Vector3()).applyMatrix4(child.matrixWorld);
    const rotation=new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().extractRotation(child.matrixWorld));
    const piece=pieces.find(p=>p.id===child.name);
    const rectangular=!!piece&&piece.part.shape==="rectangle"&&!(piece.part.cutouts?.length);
    return {id:child.name,box,obb:new OBB(center,half,rotation),rectangular};
  });
  const bounds=new THREE.Box3().setFromObject(group,true);
  const size=bounds.getSize(new THREE.Vector3()).multiplyScalar(1000);
  const possible:Array<{a:string;b:string;overlapMm:number[];orientedCandidate:boolean;rectangularOverlap:boolean}>=[];
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
    const a=rows[i],b=rows[j];
    const overlap=new THREE.Vector3().subVectors(a.box.max.clone().min(b.box.max),a.box.min.clone().max(b.box.min)).multiplyScalar(1000);
    if(overlap.x>toleranceMm&&overlap.y>toleranceMm&&overlap.z>toleranceMm){const orientedCandidate=a.obb.intersectsOBB(b.obb,1e-10);possible.push({a:a.id,b:b.id,overlapMm:overlap.toArray(),orientedCandidate,rectangularOverlap:orientedCandidate&&a.rectangular&&b.rectangular});}
  }
  return {sizeMm:size.toArray(),possible,orientedCount:possible.filter(p=>p.orientedCandidate).length,rectangularCount:possible.filter(p=>p.rectangularOverlap).length};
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
