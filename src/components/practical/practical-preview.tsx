"use client";
import {useEffect,useMemo,useState} from "react";
import {Canvas,useThree} from "@react-three/fiber";
import {OrbitControls} from "@react-three/drei";
import * as THREE from "three";
import type {AppLocale} from "@/i18n/routing";
import type {CompiledPracticalModel,PracticalCutPart} from "@/lib/practical/compiler";
import {panelAssembly,type AssemblyPiece} from "@/lib/practical/panel-assembly";
import {assemblyGroup,completeView,disposeGroup,partColor,partGeometry,updateAssemblyView,type ViewOptions} from "@/lib/practical/assembly-scene";
import {assemblyDiagnostics,meshExport} from "@/lib/practical/assembly-diagnostics";
import {timberPreview,type TimberPreview} from "@/lib/practical/timber-preview";
import {LocalAR} from "./local-ar";
import {formatDecimal} from "@/lib/number-format";

function PartMesh({part}:{part:PracticalCutPart}){
  const geometry=useMemo(()=>{const g=partGeometry(part);g.center();return g;},[part]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry}><meshStandardMaterial color={partColor(part)}/></mesh>;
}
type SectionView={axis:"x"|"y"|"z";offsetMm:number;reverse:boolean};
function LayeredAssembly({pieces,visiblePieces,options,section}:{pieces:AssemblyPiece[];visiblePieces:AssemblyPiece[];options:ViewOptions;section:SectionView|null}){
  const group=useMemo(()=>assemblyGroup(pieces,completeView),[pieces]);
  const invalidate=useThree(state=>state.invalidate);
  useEffect(()=>{
    updateAssemblyView(group,pieces,options,new Set(visiblePieces.map(p=>p.id)));
    invalidate();
  },[group,pieces,options,visiblePieces,invalidate]);
  useEffect(()=>{
    const normal=new THREE.Vector3();
    if(section)normal[section.axis]=section.reverse?-1:1;
    const plane=section?new THREE.Plane(normal,-normal[section.axis]*section.offsetMm/1000):null;
    group.traverse(obj=>{
      if(obj instanceof THREE.Mesh){
        const materials=Array.isArray(obj.material)?obj.material:[obj.material];
        for(const material of materials){
          const side=plane?THREE.DoubleSide:THREE.FrontSide;
          const shaderChanged=(material.clippingPlanes?.length??0)!==(plane?1:0)||material.side!==side;
          material.clippingPlanes=plane?[plane]:[];material.side=side;
          if(shaderChanged)material.needsUpdate=true;
        }
      }
    });
    invalidate();
  },[group,section,invalidate]);
  useEffect(()=>()=>disposeGroup(group),[group]);
  return <primitive object={group}/>;
}
function TimberOverlay({parts}:{parts:TimberPreview[]}){
  return <group>{parts.map(p=><mesh key={p.id} position={p.center}><boxGeometry args={p.size}/><meshStandardMaterial color="#a56832" transparent opacity={0.8}/></mesh>)}</group>;
}
export function PracticalPreview({compiled,locale}:{compiled:CompiledPracticalModel;locale:AppLocale}){
  const sr=locale==="sr";
  const assembly=useMemo(()=>panelAssembly(compiled),[compiled]);
  const [id,setId]=useState(assembly?"assembly":compiled.cutParts[0]?.id??"");
  const [options,setOptions]=useState<ViewOptions>(completeView);
  const [notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
  const [ar,setAr]=useState(false);
  const [audit,setAudit]=useState(false);
  const [showTimber,setShowTimber]=useState(false);
  const timber=useMemo(()=>timberPreview(compiled),[compiled]);
  const [sectionAxis,setSectionAxis]=useState<"none"|"x"|"y"|"z">("none");
  const [sectionOffset,setSectionOffset]=useState(0),[sectionReverse,setSectionReverse]=useState(false);
  const section=useMemo<SectionView|null>(()=>sectionAxis==="none"?null:{axis:sectionAxis,offsetMm:sectionOffset,reverse:sectionReverse},[sectionAxis,sectionOffset,sectionReverse]);
  const [selectedPiece,setSelectedPiece]=useState("");
  const diagnostics=useMemo(()=>audit&&assembly?assemblyDiagnostics(assembly):null,[audit,assembly]);
  const focused=assembly?.find(p=>p.id===selectedPiece);
  async function downloadMesh(format:"obj"|"stl"){
    if(!assembly||busy)return;
    setBusy(true);setNotice("");
    try{
      const data=await meshExport(assembly,format);
      if(typeof data!=="string")throw Error("Expected text mesh");
      const url=URL.createObjectURL(new Blob([data],{type:format==="obj"?"text/plain":"model/stl"}));
      const a=document.createElement("a");a.href=url;a.download=compiled.model.slug+"-"+compiled.planFingerprint+"-mm."+format;document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch{setNotice(sr?"Izvoz nije uspeo.":"Export failed.");}finally{setBusy(false);}
  }
  const [stage,setStage]=useState(4),[playing,setPlaying]=useState(false);
  const staged=useMemo(()=>assembly?.filter(p=>stage===4||stage>=1&&p.layer==="shell"&&!p.roof||stage>=2&&p.layer==="insulation"&&!p.roof||stage>=3&&(p.layer==="lining"||p.layer==="divider")&&!p.roof)??null,[assembly,stage]);
  useEffect(()=>{
    if(!playing)return;
    const timers=[1,2,3,4].map(n=>window.setTimeout(()=>{setStage(n);if(n===4)setPlaying(false);},n*1100));
    return()=>timers.forEach(window.clearTimeout);
  },[playing]);
  const stages=sr?["Početak","Spoljne ploče","Izolacija","Obloge i pregrade","Kompletan prikaz sa krovom"]:["Start","Outer panels","Insulation","Lining and dividers","Full view with roof"];
  const part=compiled.cutParts.find(p=>p.id===id);
  const e=compiled.envelope;
  const sectionLimit=Math.ceil(Math.max(e.widthMm,e.depthMm,e.heightMm)+600);
  const span=Math.max(0.25,(part?Math.max(part.widthMm,part.heightMm,part.thicknessMm):Math.max(e.widthMm,e.depthMm,e.heightMm))/1000);
  const assembled=id==="assembly"&&assembly!==null;
  async function exportGlb(){
    if(!assembly||busy)return;
    setBusy(true);setNotice("");
    let group:THREE.Group|undefined;
    try{
      group=assemblyGroup(assembly,completeView);
      group.name=compiled.model.slug;
      group.userData={fingerprint:compiled.planFingerprint,units:"m",scope:"panel-layer-visualization-only"};
      const {GLTFExporter}=await import("three/addons/exporters/GLTFExporter.js");
      const data=await new GLTFExporter().parseAsync(group,{binary:true});
      if(!(data instanceof ArrayBuffer))throw Error("Expected GLB");
      const url=URL.createObjectURL(new Blob([data],{type:"model/gltf-binary"}));
      const a=document.createElement("a");a.href=url;a.download=compiled.model.slug+"-"+compiled.planFingerprint+".glb";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch{setNotice(sr?"GLB izvoz nije uspeo.":"GLB export failed.");}
    finally{if(group)disposeGroup(group);setBusy(false);}
  }
  const visiblePieces=useMemo(()=>focused?staged?.filter(p=>p.id===focused.id)??null:staged,[focused,staged]);
  const target: [number,number,number]=assembled?[0,e.heightMm/2000,0]:[0,0,0];
  return <>
    {compiled.cutParts.length>0&&<label><span>{sr?"Prikaz":"View"}</span><select value={id} onChange={event=>{setId(event.target.value);setAr(false);setPlaying(false);}}>{assembly&&<option value="assembly">{sr?"Sklop ploča i izolacije":"Panel and insulation assembly"}</option>}{compiled.cutParts.map(p=><option key={p.id} value={p.id}>{sr?p.nameSr:p.nameEn} × {p.quantity}</option>)}</select></label>}
    {assembled&&<>
      <fieldset><legend>{sr?"Redosled prikaza slojeva":"Layer visualization sequence"}</legend>
        <label><span>{stages[stage]}</span><input type="range" min={0} max={4} step={1} value={stage} onChange={e=>{setPlaying(false);setStage(Number(e.target.value));}}/></label>
        <button type="button" onClick={()=>{if(playing){setPlaying(false);}else{setStage(0);setPlaying(true);}}}>{playing?(sr?"Zaustavi":"Stop"):(sr?"Pokreni prikaz":"Play sequence")}</button>
        <p>{sr?"Vizuelni pregled slojeva, ne redosled bezbednog sklapanja ili zamena za uputstvo.":"Visual layer overview, not a safe assembly order or substitute for the guide."}</p>
      </fieldset>
      {([["roof","Krov","Roof"],["insulation","Izolacija","Insulation"],["lining","Unutrašnja obloga","Lining"]] as const).map(([key,ss,ee])=><label key={key} className="check-line"><input type="checkbox" checked={options[key]} onChange={ev=>setOptions(old=>({...old,[key]:ev.target.checked}))}/>{sr?ss:ee}</label>)}
      <label><span>{sr?"Razmak delova (mm)":"Exploded spacing (mm)"}: {Math.round(options.exploded*1000)}</span><input type="range" min={0} max={200} step={10} value={options.exploded*1000} onChange={ev=>setOptions(old=>({...old,exploded:Number(ev.target.value)/1000}))}/></label>
      {timber.length>0&&<details><summary>{sr?"Šematski prikaz letvi i podizanja":"Schematic timber and raising supports"}</summary>
        <label><input type="checkbox" checked={showTimber} onChange={ev=>setShowTimber(ev.target.checked)}/>{sr?"Prikaži letve i oslonce (šematski)":"Show timber and supports (schematic)"}</label>
        <p>{sr?"Dimenzije letvi potiču iz kompajlera; položaji su predlog vizualizacije, nisu detalji spojeva. Preklapanje sa izolacijom nije rešeno. Prikaz je dostupan samo za kompletan sklop bez preseka ili rastavljanja; nije deo izvoza ili dijagnostike.":"Timber sizes come from the compiler; positions are schematic visualization, not joinery details. Insulation interference is unresolved. Available only for full unsectioned, unexploded view; excluded from exports and diagnostics."}</p>
        <ul>{timber.map(p=><li key={p.id}>{p.id} · {p.size.map(v=>Math.round(v*1000)).join(" × ")} mm</li>)}</ul>
        <p>{sr?"Okovi i pričvršćivači nemaju definisanu geometriju; ostaju u spisku materijala.":"Hardware and fasteners lack defined geometry; they remain in the bill of materials."}</p>
      </details>}
      <details><summary>{sr?"Interaktivni 3D preseci":"Interactive 3D sections"}</summary>
        <label><span>{sr?"Ravan preseka":"Section plane"}</span><select value={sectionAxis} onChange={ev=>{setSectionAxis(ev.target.value as typeof sectionAxis);setSectionOffset(0);}}>
          <option value="none">{sr?"Isključeno":"Off"}</option><option value="x">{sr?"Uzdužni (X)":"Longitudinal (X)"}</option><option value="z">{sr?"Poprečni (Z)":"Transverse (Z)"}</option><option value="y">{sr?"Horizontalni (Y)":"Horizontal (Y)"}</option>
        </select></label>
        {section&&<><label><span>{sr?"Položaj ravni":"Plane position"}: {sectionOffset} mm</span><input type="range" min={-sectionLimit} max={sectionLimit} step={1} value={sectionOffset} onChange={ev=>setSectionOffset(Number(ev.target.value))}/></label>
          <label><input type="checkbox" checked={sectionReverse} onChange={ev=>setSectionReverse(ev.target.checked)}/>{sr?"Obrni vidljivu stranu":"Reverse visible side"}</label></>}
        <p>{sr?"Vizuelno odsecanje na ravni, u koordinatama prikaza. Presečene površine nisu zatvorene; izvoz zadržava ceo sklop.":"Visual plane clipping in preview coordinates. Cut surfaces are not capped; exports retain the complete assembly."}</p>
      </details>
      <details><summary>{sr?"Geometrijski pregled i dodatni izvoz":"Geometry inspection and additional exports"}</summary>
        <label><span>{sr?"Deo u sklopu":"Assembly part"}</span><select value={selectedPiece} onChange={e=>setSelectedPiece(e.target.value)}><option value="">{sr?"Svi delovi":"All parts"}</option>{assembly?.map(p=><option value={p.id} key={p.id}>{p.id} · {sr?p.part.nameSr:p.part.nameEn}</option>)}</select></label>
        {focused&&<p>{focused.part.id} · {focused.part.materialId} · {focused.part.widthMm} × {focused.part.heightMm} × {focused.part.thicknessMm} mm</p>}
        <label><input type="checkbox" checked={audit} onChange={e=>setAudit(e.target.checked)}/>{sr?"Proveri moguće preklapanje omotača delova":"Check possible bounding-box overlaps"}</label>
        {diagnostics&&<><p>{sr?"Spoljašnji omotač 3D prikaza":"3D preview bounds"}: {diagnostics.sizeMm.map(v=>formatDecimal(v, 1, locale)).join(" × ")} mm · {sr?"Moguća preklapanja":"Possible overlaps"}: {diagnostics.possible.length} · OBB: {diagnostics.orientedCount} · {sr?"Preklapanja pravougaonih ploča":"Rectangular panel overlaps"}: {diagnostics.rectangularCount}</p><ul>{diagnostics.possible.map(p=><li key={p.a+"-"+p.b}>{p.a} / {p.b} · {p.overlapMm.map(v=>formatDecimal(v, 1, locale)).join(" × ")} mm · {p.rectangularOverlap?(sr?"preklapanje modelovanih punih pravougaonih delova":"modelled solid rectangular overlap"):p.orientedCandidate?(sr?"OBB kandidat":"OBB candidate"):(sr?"odbačeno OBB proverom":"rejected by OBB")}</li>)}</ul></>}
        <p>{sr?"AABB i OBB dijagnostika koriste granične kutije, ne stvarne preseke čvrstih tela. OBB uvažava rotaciju, ali otvori i kosi obrisi mogu dati lažne nalaze. Za pune pravougaone delove bez otvora OBB predstavlja samu zapreminu (uz toleranciju). Nula nalaza ne potvrđuje kompletan sklop. OBJ/STL su u mm, bez garancije zatvorene mreže ili štampe; OBJ ne sadrži MTL.":"AABB and OBB diagnostics use bounding boxes, not solid intersections. OBB accounts for rotation, but openings and sloped contours can produce false positives. For solid rectangular parts without openings, OBB represents the volume itself (with tolerance). Zero findings do not certify the full assembly. OBJ/STL coordinates are mm, no watertightness or printability guarantee; OBJ has no MTL."}</p>
        <button type="button" disabled={busy} onClick={()=>void downloadMesh("obj")}>OBJ (mm)</button>
        <button type="button" disabled={busy} onClick={()=>void downloadMesh("stl")}>STL (mm)</button>
      </details>
      <button type="button" disabled={busy} onClick={exportGlb}>{busy?(sr?"Izvoz…":"Exporting…"):(sr?"Izvezi sklop (GLB)":"Export assembly (GLB)")}</button>
      <button type="button" onClick={()=>setAr(v=>!v)}>{ar?(sr?"Zatvori AR":"Close AR"):(sr?"Otvori lokalni AR":"Open local AR")}</button>
      <p role="status">{notice}</p>
      {ar&&assembly&&<LocalAR pieces={assembly} locale={locale}/>}
    </>}
    <p>{part?`${part.widthMm} × ${part.heightMm} × ${part.thicknessMm} mm`:`${e.widthMm} × ${e.depthMm} × ${e.heightMm} mm`}</p>
    <div className="practical-preview-canvas" aria-label={sr?"Rotirajući 3D pregled":"Rotatable 3D preview"}>
      <Canvas key={id} onCreated={({gl})=>{gl.localClippingEnabled=true;}} camera={{position:[span*1.7,target[1]+span*1.2,span*2.3],fov:45}} dpr={[1,1.5]} frameloop="demand" fallback={<p>{sr?"WebGL nije dostupan; koristite tehnički crtež.":"WebGL unavailable; use the technical drawing."}</p>}>
        <ambientLight intensity={1.2}/><directionalLight position={[3,5,4]} intensity={2}/>
        {assembled&&visiblePieces?<LayeredAssembly pieces={assembly!} visiblePieces={visiblePieces} options={options} section={section}/>:part?<PartMesh part={part}/>:<mesh><boxGeometry args={[e.widthMm/1000,e.heightMm/1000,e.depthMm/1000]}/><meshStandardMaterial wireframe color="#6595a3"/></mesh>}
        {assembled&&showTimber&&stage===4&&!focused&&!section&&options.roof&&options.insulation&&options.lining&&options.exploded===0&&<TimberOverlay parts={timber}/>}
        <OrbitControls makeDefault target={target} enablePan enableZoom/>
      </Canvas>
    </div>
    <p className="field-help">{sr?"Sklop prikazuje ploče, izolaciju, oblogu i pregrade samo kompatibilnih planova bez problema geometrije. Kanonski prikaz ne uključuje ram, okove, spojeve, pokrivač ili podizanje iznad tla; letve su zaseban šematski sloj. Izolacija pre segmentiranja predstavlja projektovani oblik. GLB je vizualizacija u metrima, ne potvrda proizvodnje ili CNC dokument.":"Assembly shows panels, insulation, lining and dividers only for compatible plans with no geometry diagnostics. Canonical view omits frame, hardware, joints, covering and ground lift; timber is a separate schematic overlay. Unsegmented insulation shows design intent. GLB is a visualization in metres, not manufacturing approval or CNC documentation."}</p>
  </>;
}
