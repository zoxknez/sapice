"use client";
import {useEffect,useRef,useState} from "react";
import * as THREE from "three";
import type {AppLocale} from "@/i18n/routing";
import type {AssemblyPiece} from "@/lib/practical/panel-assembly";
import {assemblyGroup,completeView,disposeGroup} from "@/lib/practical/assembly-scene";

/** WebXR hit testing is local to the browser/device. No camera frames are uploaded. */
export function LocalAR({pieces,locale}:{pieces:AssemblyPiece[];locale:AppLocale}){
  const sr=locale==="sr";
  const host=useRef<HTMLDivElement>(null);
  const [status,setStatus]=useState("");
  const [supported,setSupported]=useState(false);
  const startRef=useRef<(()=>Promise<void>)|null>(null);
  useEffect(()=>{
    let canceled=false;
    let renderer:THREE.WebGLRenderer|undefined;
    let session:XRSession|undefined;
    let hitSource:XRHitTestSource|undefined;
    let group:THREE.Group|undefined;
    let reticle:THREE.Mesh|undefined;
    const parent=host.current;
    let starting=false;
    const release=()=>{
      renderer?.setAnimationLoop(null);
      hitSource?.cancel();hitSource=undefined;
      if(group){disposeGroup(group);group=undefined;}
      if(reticle){reticle.geometry.dispose();(reticle.material as THREE.Material).dispose();reticle=undefined;}
      if(renderer){renderer.domElement.remove();renderer.dispose();renderer=undefined;}
    };
    const xr=navigator.xr;
    if(!xr||!parent){
      const timer=window.setTimeout(()=>setStatus(sr?"WebXR nije dostupan na ovom uređaju.":"WebXR is unavailable on this device."),0);
      return()=>window.clearTimeout(timer);
    }
    xr.isSessionSupported("immersive-ar").then(value=>{if(!canceled){setSupported(value);if(!value)setStatus(sr?"Uređaj ne podržava WebXR AR.":"Device does not support WebXR AR.");}}).catch(()=>{if(!canceled)setStatus(sr?"AR provera nije uspela.":"AR capability check failed.");});
    async function start(){
      if(canceled||session||starting||!xr||!parent)return;
      starting=true;
      try{
        session=await xr.requestSession("immersive-ar",{requiredFeatures:["hit-test","local"]});
        if(canceled){await session.end();return;}
        const scene=new THREE.Scene();
        const camera=new THREE.PerspectiveCamera(65,1,0.01,20);
        renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
        renderer.setSize(320,240);renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType("local");
        parent.appendChild(renderer.domElement);
        scene.add(new THREE.HemisphereLight(0xffffff,0x666666,2));
        group=assemblyGroup(pieces,completeView);
        group.visible=false;scene.add(group);
        reticle=new THREE.Mesh(new THREE.RingGeometry(.07,.09,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x15aa66,side:THREE.DoubleSide}));
        reticle.matrixAutoUpdate=false;reticle.visible=false;scene.add(reticle);
        session.addEventListener("select",()=>{
          if(!reticle?.visible||!group)return;
          group.position.setFromMatrixPosition(reticle.matrix);
          // Preserve world-up and 1:1 scale, even if the hit plane is tilted.
          group.visible=true;
        });
        session.addEventListener("end",()=>{release();session=undefined;if(!canceled)setStatus(sr?"AR sesija završena.":"AR session ended.");});
        await renderer.xr.setSession(session);
        const viewer=await session.requestReferenceSpace("viewer");
        if(!session.requestHitTestSource)throw Error("hit test unavailable");
        hitSource=await session.requestHitTestSource({space:viewer});
        renderer.setAnimationLoop((_time,frame)=>{
          if(!renderer||!reticle||!frame||!hitSource)return;
          const ref=renderer.xr.getReferenceSpace();
          const hit=frame.getHitTestResults(hitSource)[0];
          const pose=ref&&hit?hit.getPose(ref):null;
          reticle.visible=!!pose;
          if(pose)reticle.matrix.fromArray(pose.transform.matrix);
          renderer.render(scene,camera);
        });
        setStatus(sr?"Usmerite kameru ka ravnoj podlozi, zatim dodirnite ekran za postavljanje.":"Point at a level surface, then tap to place.");
      }catch{
        try{await session?.end();}catch{/* already ended */}
        release();
        if(!canceled)setStatus(sr?"AR sesija nije dostupna ili dozvola nije odobrena.":"AR session unavailable or permission denied.");
      }finally{starting=false;}
    }
    startRef.current=start;
    return()=>{
      canceled=true;startRef.current=null;
      if(session)void session.end().catch(()=>{});
      release();
    };
  },[pieces,sr]);
  return <div className="budget-panel">
    <p>{sr?"Lokalni WebXR prikaz u metrima, na podržanim uređajima. Kamera se aktivira tek na zahtev. Procena ravni zavisi od uređaja; nije alat za merenje prostora.":"Local WebXR placement in metres on supported devices. Camera starts only on request. Plane tracking depends on the device; not a measuring instrument."}</p>
    <button type="button" disabled={!supported} onClick={()=>void startRef.current?.()}>{sr?"Pokreni AR sesiju":"Start AR session"}</button>
    <p role="status">{status}</p><div ref={host}/>
  </div>;
}
