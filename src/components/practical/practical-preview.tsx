"use client";
import {useEffect, useMemo, useState} from "react";
import {Canvas} from "@react-three/fiber";
import {OrbitControls} from "@react-three/drei";
import * as THREE from "three";
import type {AppLocale} from "@/i18n/routing";
import type {CompiledPracticalModel, PracticalCutPart} from "@/lib/practical/compiler";

function PartMesh({part}: {part: PracticalCutPart}) {
  const geometry = useMemo(() => {
    const w = part.widthMm / 1000, h = part.heightMm / 1000;
    const rear = part.shape === "trapezoid" ? (part.trapezoidRearHeightMm ?? part.heightMm) / 1000 : h;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(w, 0); shape.lineTo(w, rear); shape.lineTo(0, h); shape.closePath();
    for (const cut of part.cutouts ?? []) {
      const x = cut.xMm / 1000, y = h - (cut.yMm + cut.heightMm) / 1000;
      const cw = cut.widthMm / 1000, ch = cut.heightMm / 1000;
      const r = Math.min(cut.radiusMm / 1000, cw / 2, ch / 2);
      if (x < 0 || y < 0 || x + cw > w || y + ch > Math.min(h, rear)) continue;
      const hole = new THREE.Path();
      hole.moveTo(x+r,y); hole.lineTo(x+cw-r,y); hole.quadraticCurveTo(x+cw,y,x+cw,y+r);
      hole.lineTo(x+cw,y+ch-r); hole.quadraticCurveTo(x+cw,y+ch,x+cw-r,y+ch);
      hole.lineTo(x+r,y+ch); hole.quadraticCurveTo(x,y+ch,x,y+ch-r);
      hole.lineTo(x,y+r); hole.quadraticCurveTo(x,y,x+r,y); hole.closePath();
      shape.holes.push(hole);
    }
    const mesh = new THREE.ExtrudeGeometry(shape, {depth: part.thicknessMm / 1000, bevelEnabled: false, curveSegments: 16});
    mesh.center();
    return mesh;
  }, [part]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry}><meshStandardMaterial color={part.materialId === "xps" ? "#75a8ca" : part.materialId === "eps" ? "#dddddd" : "#bc9666"} /></mesh>;
}
export function PracticalPreview({compiled, locale}: {compiled: CompiledPracticalModel; locale: AppLocale}) {
  const sr = locale === "sr";
  const [id, setId] = useState(compiled.cutParts[0]?.id ?? "");
  const part = compiled.cutParts.find((item) => item.id === id);
  const e = compiled.envelope;
  const span = Math.max(0.25, (part ? Math.max(part.widthMm, part.heightMm, part.thicknessMm) : Math.max(e.widthMm, e.depthMm, e.heightMm)) / 1000);
  return <>
    {compiled.cutParts.length > 0 && <label><span>{sr ? "Izaberi deo" : "Select part"}</span><select value={id} onChange={(event) => setId(event.target.value)}>{compiled.cutParts.map((p) => <option key={p.id} value={p.id}>{sr ? p.nameSr : p.nameEn} × {p.quantity}</option>)}</select></label>}
    <p>{part ? `${part.widthMm} × ${part.heightMm} × ${part.thicknessMm} mm` : `${e.widthMm} × ${e.depthMm} × ${e.heightMm} mm`}</p>
    <div style={{height: 320}} aria-label={sr ? "Rotirajući 3D prikaz; tehnički crtež ispod je referenca" : "Rotatable 3D preview; technical drawing is the reference"}>
      <Canvas key={id} camera={{position:[span*1.4,span*1.1,span*2], fov: 45}} dpr={[1,1.5]} frameloop="demand" fallback={<p>{sr ? "WebGL nije dostupan; koristite tehnički crtež." : "WebGL unavailable; use the technical drawing."}</p>}>
        <ambientLight intensity={1.1}/><directionalLight position={[3,5,4]} intensity={2}/>
        {part ? <PartMesh part={part}/> : <mesh><boxGeometry args={[e.widthMm/1000,e.heightMm/1000,e.depthMm/1000]}/><meshStandardMaterial wireframe color="#6595a3"/></mesh>}
        <OrbitControls makeDefault enablePan enableZoom />
      </Canvas>
    </div>
    <p className="field-help">{sr ? "Otvori koji ne staju u pojednostavljeni obris nisu prikazani; krojna lista i crtež su referenca. Ne koristiti ovaj prikaz za CNC." : "Openings that do not fit the simplified outline are omitted; use the cut list and drawing as reference. Not for CNC."}</p>
  </>;
}
