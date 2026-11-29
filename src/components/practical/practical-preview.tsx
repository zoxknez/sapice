"use client";
import {useEffect, useMemo, useState} from "react";
import {Canvas} from "@react-three/fiber";
import {OrbitControls} from "@react-three/drei";
import * as THREE from "three";
import type {AppLocale} from "@/i18n/routing";
import type {CompiledPracticalModel, PracticalCutPart} from "@/lib/practical/compiler";

function PartMesh({part, position = [0,0,0], rotation = [0,0,0]}: {part: PracticalCutPart; position?: [number,number,number]; rotation?: [number,number,number]}) {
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
  return <mesh geometry={geometry} position={position} rotation={rotation}><meshStandardMaterial color={part.materialId === "xps" ? "#75a8ca" : part.materialId === "eps" ? "#dddddd" : "#bc9666"} /></mesh>;
}
/** Shell-only visualisation derived from the compiler's outer panels. No frame, liner,
 * insulation, fasteners or structural validation is implied. */
function PanelShell({compiled, roof}: {compiled: CompiledPracticalModel; roof: boolean}) {
  const p = compiled.model.params;
  if (p.family !== "PANEL_BOX") return null;
  const get = (id: string) => compiled.cutParts.find((part) => part.id === id);
  const W = p.outer.widthMm/1000, D = p.outer.depthMm/1000, Hf = p.outer.frontHeightMm/1000, Hr = p.outer.rearHeightMm/1000;
  const ts = p.shell.thicknessMm/1000, base = p.hasFloor ? ts : 0;
  const floor = get("shell-floor"), front = get("shell-front"), rear = get("shell-rear"), side = get("shell-side"), sideOpening = get("shell-side-opening"), top = get("shell-roof");
  const fall = Math.atan2(Hf-Hr,D);
  const roofRotation: [number,number,number] = [Math.PI/2+fall,0,0];
  return <group position={[0,-(Hf+Hr)/4,0]}>
    {floor && <PartMesh part={floor} position={[0,ts/2,0]} rotation={[Math.PI/2,0,0]}/>}
    {front && <PartMesh part={front} position={[0,base+front.heightMm/2000,-D/2+ts/2]}/>}
    {rear && <PartMesh part={rear} position={[0,base+rear.heightMm/2000,D/2-ts/2]}/>}
    {side && <PartMesh part={side} position={[-W/2+ts/2,base+side.heightMm/2000,0]} rotation={[0,-Math.PI/2,0]}/>}
    {(sideOpening ?? side) && <PartMesh part={(sideOpening ?? side)!} position={[W/2-ts/2,base+(sideOpening ?? side)!.heightMm/2000,0]} rotation={[0,-Math.PI/2,0]}/>}
    {roof && top && <PartMesh part={top} position={[0,(Hf+Hr)/2-ts/2,0]} rotation={roofRotation}/>}
  </group>;
}
export function PracticalPreview({compiled, locale}: {compiled: CompiledPracticalModel; locale: AppLocale}) {
  const sr = locale === "sr";
  const [id, setId] = useState(compiled.model.params.family === "PANEL_BOX" ? "shell-preview" : compiled.cutParts[0]?.id ?? "");
  const [roof, setRoof] = useState(true);
  const shell = id === "shell-preview" && compiled.model.params.family === "PANEL_BOX";
  const part = compiled.cutParts.find((item) => item.id === id);
  const e = compiled.envelope;
  const span = Math.max(0.25, (part ? Math.max(part.widthMm, part.heightMm, part.thicknessMm) : Math.max(e.widthMm, e.depthMm, e.heightMm)) / 1000);
  return <>
    {compiled.cutParts.length > 0 && <label><span>{sr ? "Izaberi deo" : "Select part"}</span><select value={id} onChange={(event) => setId(event.target.value)}>{compiled.model.params.family === "PANEL_BOX" && <option value="shell-preview">{sr ? "Sastavljeni spoljni omotač" : "Assembled outer shell"}</option>}{compiled.cutParts.map((p) => <option key={p.id} value={p.id}>{sr ? p.nameSr : p.nameEn} × {p.quantity}</option>)}</select></label>}
    {shell && <label className="check-line"><input type="checkbox" checked={roof} onChange={(e) => setRoof(e.target.checked)} />{sr ? "Prikaži krov" : "Show roof"}</label>}
    <p>{part ? `${part.widthMm} × ${part.heightMm} × ${part.thicknessMm} mm` : `${e.widthMm} × ${e.depthMm} × ${e.heightMm} mm`}</p>
    <div style={{height: 320}} aria-label={sr ? "Rotirajući 3D prikaz; tehnički crtež ispod je referenca" : "Rotatable 3D preview; technical drawing is the reference"}>
      <Canvas key={id} camera={{position:[span*1.4,span*1.1,span*2], fov: 45}} dpr={[1,1.5]} frameloop="demand" fallback={<p>{sr ? "WebGL nije dostupan; koristite tehnički crtež." : "WebGL unavailable; use the technical drawing."}</p>}>
        <ambientLight intensity={1.1}/><directionalLight position={[3,5,4]} intensity={2}/>
        {shell ? <PanelShell compiled={compiled} roof={roof}/> : part ? <PartMesh part={part}/> : <mesh><boxGeometry args={[e.widthMm/1000,e.heightMm/1000,e.depthMm/1000]}/><meshStandardMaterial wireframe color="#6595a3"/></mesh>}
        <OrbitControls makeDefault enablePan enableZoom />
      </Canvas>
    </div>
    <p className="field-help">{sr ? "Otvori koji ne staju u pojednostavljeni obris nisu prikazani; krojna lista i crtež su referenca. Ne koristiti ovaj prikaz za CNC." : "Openings that do not fit the simplified outline are omitted; use the cut list and drawing as reference. Not for CNC."}</p>
  </>;
}
