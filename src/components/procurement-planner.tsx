"use client";
import {useEffect,useMemo,useState} from "react";
import type {CatalogEntry} from "@/lib/catalog/entries";
import type {AppLocale} from "@/i18n/routing";
import {budgetEstimate,emptyPriceProfile} from "@/lib/catalog/budget";
import {emptyWorkshop,type Workshop} from "@/lib/catalog/inventory";
import {readWorkshop} from "@/components/catalog/workshop-compare";
import {unitLabel} from "@/components/catalog/units";
import {optimizeBasket,type Quote} from "@/lib/catalog/procurement";
import {downloadCutCsv} from "@/components/practical/cut-order";
import {currencies,formatMoney,isCurrency,type Currency} from "@/lib/currency";

const supplierIds=["A","B","C"] as const;
type Cell={quantity:string;price:string};
function BasketEditor({entry,locale}:{entry:CatalogEntry;locale:AppLocale}){
  const sr=locale==="sr";
  const [units,setUnits]=useState(1),[currency,setCurrency]=useState<Currency>("RSD");
  const [workshop,setWorkshop]=useState<Workshop>(emptyWorkshop),[useOwned,setUseOwned]=useState(false);
  const [names,setNames]=useState<string[]>(["A","B","C"]),[delivery,setDelivery]=useState<string[]>(["","",""]);
  const [cells,setCells]=useState<Record<string,Cell>>({});
  const [ready,setReady]=useState(false);
  useEffect(()=>{const timer=window.setTimeout(()=>{setWorkshop(readWorkshop());setReady(true);},0);return()=>window.clearTimeout(timer);},[]);
  const rows=useMemo(()=>budgetEstimate(entry,emptyPriceProfile,useOwned?workshop:emptyWorkshop,units).lines.map((line,i)=>({...line,id:String(i),material:entry.requiredMaterials[i]})).filter(r=>r.toBuy>0),[entry,units,workshop,useOwned]);
  const active=supplierIds.filter((_,i)=>delivery[i].trim()!=="");
  const quotes:Quote[]=[];
  let invalid=false;
  for(const row of rows)for(const id of active){
    const cell=cells[row.id+":"+id];
    if(!cell||(!cell.quantity.trim()&&!cell.price.trim()))continue;
    if(!cell.quantity.trim()||!cell.price.trim()){invalid=true;continue;}
    quotes.push({requirementId:row.id,supplierId:id,packQuantity:Number(cell.quantity),packPrice:Number(cell.price)});
  }
  const result=invalid?{status:"INVALID" as const}:optimizeBasket(rows.map(r=>({id:r.id,quantity:r.toBuy})),active.map(id=>({id,delivery:Number(delivery[supplierIds.indexOf(id)])})),quotes);
  const name=(id:string)=>names[supplierIds.indexOf(id as typeof supplierIds[number])]||id;
  const fmt=(v:number)=>formatMoney(v,currency,locale);
  const setCell=(key:string,field:keyof Cell,value:string)=>setCells(prev=>({...prev,[key]:{quantity:prev[key]?.quantity??"",price:prev[key]?.price??"",[field]:value}}));
  return <div className="budget-panel">
    <p><code>{entry.planFingerprint}</code></p>
    <label><span>{sr?"Broj skloništa":"Shelter count"}</span><input type="number" min={1} max={30} value={units} onChange={e=>setUnits(Math.max(1,Math.min(30,Math.floor(Number(e.target.value)||1))))}/></label>
    <label><span>{sr?"Valuta (promena briše ponude)":"Currency (changing clears quotes)"}</span><select value={currency} onChange={e=>{if(!isCurrency(e.target.value))return;setCurrency(e.target.value);setDelivery(["","",""]);setCells({});}}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
    <label className="check-line"><input type="checkbox" checked={useOwned} disabled={!ready} onChange={e=>setUseOwned(e.target.checked)}/>{sr?"Oduzmi odgovarajuće zalihe iz radionice":"Deduct matching workshop stock"}</label>
    <p>{sr?"Unesite cenu celog pakovanja sa porezom i njegovu količinu u istoj jedinici kao zahtev. Dostava je fiksna po dobavljaču; unesite 0 za besplatno preuzimanje. Prazna dostava isključuje dobavljača. Prazna ponuda nije dostupna.":"Enter the tax-inclusive price of a whole package and its quantity in the required unit. Delivery is fixed per supplier; enter 0 for free collection. Blank delivery excludes a supplier. Blank quote is unavailable."}</p>
    {supplierIds.map((id,i)=><fieldset key={id}><legend>{sr?"Dobavljač":"Supplier"} {id}</legend>
      <label><span>{sr?"Naziv":"Name"}</span><input maxLength={80} value={names[i]} onChange={e=>setNames(old=>old.map((v,j)=>i===j?e.target.value:v))}/></label>
      <label><span>{sr?"Dostava":"Delivery"} ({currency})</span><input type="number" min={0} step="0.01" value={delivery[i]} onChange={e=>setDelivery(old=>old.map((v,j)=>i===j?e.target.value:v))}/></label>
    </fieldset>)}
    {rows.map(row=><fieldset key={row.id}><legend>{sr?row.labelSr:row.labelEn} · {row.toBuy} {unitLabel(row.material.unit,locale)}</legend>
      {row.material.stock&&<p>{row.material.stock.widthMm} × {row.material.stock.heightMm} × {row.material.stock.thicknessMm} mm</p>}
      {active.map(id=>{const key=row.id+":"+id;return <div key={id}><strong>{name(id)}</strong>
        <label><span>{sr?"Količina u pakovanju":"Quantity per package"}</span><input type="number" min={0.001} step="0.001" value={cells[key]?.quantity??""} onChange={e=>setCell(key,"quantity",e.target.value)}/></label>
        <label><span>{sr?"Cena pakovanja":"Package price"} ({currency})</span><input type="number" min={0} step="0.01" value={cells[key]?.price??""} onChange={e=>setCell(key,"price",e.target.value)}/></label>
      </div>;})}
    </fieldset>)}
    <div role="status" aria-live="polite">
    {result.status==="COMPLETE"?<>
      <h3>{sr?"Najjeftinija kompletna korpa prema unetim ponudama":"Lowest complete basket among entered quotes"}: {fmt(result.total)}</h3>
      <p>{sr?"Materijal":"Goods"}: {fmt(result.goods)} · {sr?"Dostava":"Delivery"}: {fmt(result.delivery)}</p>
      <ul>{result.purchases.map(p=>{const row=rows.find(r=>r.id===p.requirementId)!;return <li key={p.requirementId}>{name(p.supplierId)} · {sr?row.labelSr:row.labelEn} · {p.packs} × ({p.suppliedQuantity} {unitLabel(row.material.unit,locale)} {sr?"ukupno":"total"}) · {fmt(p.cost)}</li>;})}</ul>
      <button type="button" onClick={()=>downloadCutCsv(entry.slug+"-"+entry.planFingerprint+"-basket.csv",[
        ["model","fingerprint","units","currency","supplier","material","unit","required","packs","purchased","goods_cost"],
        ...result.purchases.map(p=>{const row=rows.find(r=>r.id===p.requirementId)!;return [entry.slug,entry.planFingerprint,units,currency,name(p.supplierId),sr?row.labelSr:row.labelEn,row.material.unit,row.toBuy,p.packs,p.suppliedQuantity,p.cost];}),
        ...result.supplierIds.map(id=>[entry.slug,entry.planFingerprint,units,currency,name(id),"DELIVERY","", "", "", "",Number(delivery[supplierIds.indexOf(id as typeof supplierIds[number])])])
      ])}>{sr?"Izvezi korpu (CSV)":"Export basket (CSV)"}</button>
    </>:result.status==="UNKNOWN"?<p>{sr?"Nedostaju ponude za":"Missing quotes for"}: {result.missing.map(id=>{const row=rows.find(r=>r.id===id);return sr?row?.labelSr:row?.labelEn;}).join(", ")}</p>:<p>{sr?"Proverite brojeve i popunite oba polja svake ponude.":"Check numbers and complete both fields of every quote."}</p>}
    </div>
    <p className="field-help">{sr?"Optimizacija je egzaktna za prikazane stavke, do tri dobavljača, jednu ponudu po stavci i dobavljaču, bez deljenja stavke ili zajedničkog pakovanja različitih stavki. Ne proverava dostupnost, minimalnu vrednost porudžbine, kompatibilnost, rad ili alat. Količine za više kućica se množe, bez serijskog nesting proračuna.":"Optimization is exact for the displayed lines, up to three suppliers, one quote per line and supplier, without splitting lines or sharing packs between lines. Availability, minimum order values, compatibility, labor and tools are not checked. Multiple shelters multiply quantities without batch nesting."}</p>
  </div>;
}
export function ProcurementPlanner({locale,entries}:{locale:AppLocale;entries:CatalogEntry[]}){
  const [slug,setSlug]=useState(entries[0]?.slug??"");
  const entry=entries.find(e=>e.slug===slug);
  const sr=locale==="sr";
  return <section className="section-inline" id="procurement"><h2>{sr?"Optimizacija nabavke i dostave":"Purchase and delivery optimization"}</h2>
    <p>{sr?"Uporedite ručno unete ponude bez API-ja ili slanja podataka.":"Compare manually entered quotes without APIs or sending data."}</p>
    <label><span>{sr?"Model":"Model"}</span><select value={slug} onChange={e=>setSlug(e.target.value)}>{entries.map(e=><option key={e.slug} value={e.slug}>{sr?e.nameSr:e.nameEn}</option>)}</select></label>
    {entry&&<BasketEditor key={entry.planFingerprint} entry={entry} locale={locale}/>}
  </section>;
}
