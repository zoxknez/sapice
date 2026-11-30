"use client";

import {useRef,useState} from "react";
import type {AppLocale} from "@/i18n/routing";

export function SharePlanButton({
  locale,
  title
}: {
  locale: AppLocale;
  title: string;
}) {
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const running=useRef(false);
  const isSr = locale === "sr";

  async function share() {
    if(running.current)return;
    running.current=true;setBusy(true);setNotice("");
    const url=window.location.href;
    try{
      if(navigator.share){
        try{await navigator.share({title,url});return;}
        catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;}
      }
      await navigator.clipboard.writeText(url);
      setNotice(isSr?"Link kopiran.":"Link copied.");
    }catch{
      setNotice(isSr?"Deljenje nije uspelo. Kopirajte adresu iz pregledača.":"Sharing failed. Copy the address from your browser.");
    }finally{running.current=false;setBusy(false);}
  }
  return (
    <div className="share-plan-action">
      <button type="button" className="button secondary" disabled={busy} onClick={()=>void share()}>
        {isSr?"Podeli plan":"Share plan"}
      </button>
      <p className="export-notice" role="status">{notice}</p>
    </div>
  );
}
