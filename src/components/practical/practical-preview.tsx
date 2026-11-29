"use client";
import {useEffect,useMemo,useState} from "react";
import {Canvas} from "@react-three/fiber";
import {OrbitControls} from "@react-three/drei";
import * as THREE from "three";
import type {AppLocale} from "@/i18n/routing";
import type {CompiledPracticalModel,PracticalCutPart} from "@/lib/practical/compiler";
import {panelAssembly,type AssemblyPiece} from "@/lib/practical/panel-assembly";
import {assemblyGroup,completeView,disposeGroup,partColor,partGeometry,type ViewOptions} from "@/lib/practical/assembly-scene";
import {LocalAR} from "./local-ar";

function PartMesh({part}:{part:PracticalCutPart}){
  const geometry=useMemo(()=>{const g=partGeometry(part);g.center();return g;},[part]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry}><meshStandardMaterial color={partColor(part)}/></mesh>;
}
function LayeredAssembly({pieces,options}:{pieces:AssemblyPiece[];options:ViewOptions}){
  const group=useMemo(()=>assemblyGroup(pieces,options),[pieces,options]);
  useEffect(()=>()=>disposeGroup(group),[group]);
  return <primitive object={group}/>;
}
export function PracticalPreview({compiled,locale}:{compiled:CompiledPracticalModel;locale:AppLocale}){
  const sr=locale==="sr";
  const assembly=useMemo(()=>panelAssembly(compiled),[compiled]);
  const [id,setId]=useState(assembly?"assembly":compiled.cutParts[0]?.id??"");
  const [options,setOptions]=useState<ViewOptions>(completeView);
  const [notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
  const [ar,setAr]=useState(false);
  const part=compiled.cutParts.find(p=>p.id===id);
  const e=compiled.envelope;
  const span=Math.max(0.25,(part?Math.max(part.widthMm,part.heightMm,part.thicknessMm):Math.max(e.widthMm,e.depthMm,e.heightMm))/1000);
  const assembled=id==="assembly"&&assembly!==null;
  async function exportGlb(){
    if(!assembly||busy)return;
    setBusy(true);setNotice("");
    const group=assemblyGroup(assembly,completeView);
    group.name=compiled.model.slug;
    group.userData={fingerprint:compiled.planFingerprint,units:"m",scope:"panel-layer-visualization-only"};
    try{
      const {GLTFExporter}=await import("three/addons/exporters/GLTFExporter.js");
      const data=await new GLTFExporter().parseAsync(group,{binary:true});
      if(!(data instanceof ArrayBuffer))throw Error("Expected GLB");
      const url=URL.createObjectURL(new Blob([data],{type:"model/gltf-binary"}));
      const a=document.createElement("a");a.href=url;a.download=compiled.model.slug+"-"+compiled.planFingerprint+".glb";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch{setNotice(sr?"GLB izvoz nije uspeo.":"GLB export failed.");}
    finally{disposeGroup(group);setBusy(false);}
  }
  const target: [number,number,number]=assembled?[0,e.heightMm/2000,0]:[0,0,0];
  return <>
    {compiled.cutParts.length>0&&<label><span>{sr?"Prikaz":"View"}</span><select value={id} onChange={event=>setId(event.target.value)}>{assembly&&<option value="assembly">{sr?"Sklop ploča i izolacije":"Panel and insulation assembly"}</option>}{compiled.cutParts.map(p=><option key={p.id} value={p.id}>{sr?p.nameSr:p.nameEn} × {p.quantity}</option>)}</select></label>}
    {assembled&&<>
      {([["roof","Krov","Roof"],["insulation","Izolacija","Insulation"],["lining","Unutrašnja obloga","Lining"]] as const).map(([key,ss,ee])=><label key={key} className="check-line"><input type="checkbox" checked={options[key]} onChange={ev=>setOptions(old=>({...old,[key]:ev.target.checked}))}/>{sr?ss:ee}</label>)}
      <label><span>{sr?"Razmak delova (mm)":"Exploded spacing (mm)"}: {Math.round(options.exploded*1000)}</span><input type="range" min={0} max={200} step={10} value={options.exploded*1000} onChange={ev=>setOptions(old=>({...old,exploded:Number(ev.target.value)/1000}))}/></label>
      <button type="button" disabled={busy} onClick={exportGlb}>{busy?(sr?"Izvoz…":"Exporting…"):(sr?"Izvezi sklop (GLB)":"Export assembly (GLB)")}</button>
      <button type="button" onClick={()=>setAr(v=>!v)}>{ar?(sr?"Zatvori AR":"Close AR"):(sr?"Otvori lokalni AR":"Open local AR")}</button>
      <p role="status">{notice}</p>
      {ar&&assembly&&<LocalAR pieces={assembly} locale={locale}/>}
    </>}
    <p>{part?`${part.widthMm} × ${part.heightMm} × ${part.thicknessMm} mm`:`${e.widthMm} × ${e.depthMm} × ${e.heightMm} mm`}</p>
    <div style={{height:360}} aria-label={sr?"Rotirajući 3D pregled":"Rotatable 3D preview"}>
      <Canvas key={id} camera={{position:[span*1.7,target[1]+span*1.2,span*2.3],fov:45}} dpr={[1,1.5]} frameloop="demand" fallback={<p>{sr?"WebGL nije dostupan; koristite tehnički crtež.":"WebGL unavailable; use the technical drawing."}</p>}>
        <ambientLight intensity={1.2}/><directionalLight position={[3,5,4]} intensity={2}/>
        {assembled?<LayeredAssembly pieces={assembly} options={options}/>:part?<PartMesh part={part}/>:<mesh><boxGeometry args={[e.widthMm/1000,e.heightMm/1000,e.depthMm/1000]}/><meshStandardMaterial wireframe color="#6595a3"/></mesh>}
        <OrbitControls makeDefault target={target} enablePan enableZoom/>
      </Canvas>
    </div>
    <p className="field-help">{sr?"Sklop prikazuje ploče, izolaciju, oblogu i pregrade samo kompatibilnih planova bez problema geometrije. Ram, okovi, spojevi, pokrivač i podizanje iznad tla nisu prikazani. Izolacija pre segmentiranja predstavlja projektovani oblik. GLB je vizualizacija u metrima, ne potvrda proizvodnje ili CNC dokument.":"Assembly shows panels, insulation, lining and dividers only for compatible plans with no geometry diagnostics. Frame, hardware, joints, covering and ground lift are omitted. Unsegmented insulation shows design intent. GLB is a visualization in metres, not manufacturing approval or CNC documentation."}</p>
  </>;
}
