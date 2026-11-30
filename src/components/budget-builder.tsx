"use client";

import {useEffect, useMemo, useRef, useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import {currencies, formatMoney, isCurrency} from "@/lib/currency";
import {Link} from "@/i18n/navigation";
import type {CatalogEntry} from "@/lib/catalog/entries";
import {defaultFinderV2Criteria, matchCatalog, type FinderV2Criteria} from "@/lib/catalog/matcher";
import {paretoFrontier} from "@/lib/catalog/pareto";
import {budgetEstimate, budgetFit, emptyPriceProfile, parsePriceProfile, priceProfileStorageKey, type PriceProfile} from "@/lib/catalog/budget";
import {emptyWorkshop, type Workshop} from "@/lib/catalog/inventory";
import {taxonomyLabel, tools, type Tool} from "@/lib/catalog/taxonomy-core";
import {RegionalPrices} from "@/components/regional-prices";
import {readWorkshop} from "@/components/catalog/workshop-compare";
import {unitLabel} from "@/components/catalog/units";
import {DesignClassTag} from "@/components/catalog/badges";
import {formatDecimal} from "@/lib/number-format";

const presetsRsd = [0, 1000, 2500, 3000, 5000, 10000, 20000];

export type UpgradeHint = {from: string; to: string | null; nameSr: string; nameEn: string; stages?: string[]};

/** Serbian plural for "cena": 1 cena, 2-4 cene, 5+ cena (11-14 cena). */
function pricesWordSr(count: number) {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return "cena";
  if (last === 1) return "cena";
  if (last >= 2 && last <= 4) return "cene";
  return "cena";
}

export function BudgetBuilder({
  locale,
  entries,
  upgrades
}: {
  locale: AppLocale;
  entries: CatalogEntry[];
  upgrades: Record<string, UpgradeHint>;
}) {
  const isSr = locale === "sr";
  const [profile, setProfile] = useState<PriceProfile>(emptyPriceProfile);
  const [ready, setReady] = useState(false);
  const [storageNotice,setStorageNotice]=useState("");
  const snapshot=useRef<string|null|undefined>(undefined);
  const lastState=useRef(JSON.stringify(emptyPriceProfile));
  const [amount, setAmount] = useState(3000);
  const [units, setUnits] = useState(1);
  const [useWorkshop, setUseWorkshop] = useState(true);
  const [workshop, setWorkshop] = useState<Workshop>(emptyWorkshop);
  const [criteria, setCriteria] = useState<FinderV2Criteria>({...defaultFinderV2Criteria, count: 1, season: "ANY"});

  const [useTools, setUseTools] = useState(false);
  const [selectedTools, setSelectedTools] = useState<Tool[]>([]);
  const [minSpace, setMinSpace] = useState({widthMm: 0, depthMm: 0, heightMm: 0, openingWidthMm: 0, openingHeightMm: 0});

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const raw=window.localStorage.getItem(priceProfileStorageKey);
        const data=raw===null?emptyPriceProfile:JSON.parse(raw);
        if(!(data&&data.version===1&&data.prices&&typeof data.prices==="object"&&!Array.isArray(data.prices)))throw Error("invalid data");
        const loaded=parsePriceProfile(data);
        snapshot.current=raw;
        lastState.current=JSON.stringify(loaded);
        setProfile(loaded);
      } catch {
        setStorageNotice(isSr?"Lokalni podaci nisu čitljivi. Izmene ostaju samo u memoriji; postojeća kopija neće biti prepisana.":"Local data is unreadable. Changes stay in memory; the existing copy will not be overwritten.");
      }
      const savedWorkshop = readWorkshop();
      setWorkshop(savedWorkshop);
      setSelectedTools(savedWorkshop.tools);
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [isSr]);

  useEffect(() => {
    if (!ready) return;
    const serialized=JSON.stringify(profile);
    if(serialized===lastState.current||snapshot.current===undefined)return;
    let notice="";
    try{
      if(window.localStorage.getItem(priceProfileStorageKey)!==snapshot.current){
        notice=isSr?"Podaci su promenjeni na drugoj stranici. Osvežite pre čuvanja. Izmene nisu sačuvane.":"Data changed elsewhere. Reload before saving. Changes are not saved.";
      }else{
        window.localStorage.setItem(priceProfileStorageKey,serialized);
        snapshot.current=serialized;lastState.current=serialized;
      }
    }catch{notice=isSr?"Čuvanje nije uspelo. Izmene su samo u memoriji.":"Saving failed. Changes are in memory only.";}
    const timer=window.setTimeout(()=>setStorageNotice(notice),0);
    return()=>window.clearTimeout(timer);
  }, [profile, ready, isSr]);

  const candidates = useMemo(() => {
    const measured = Object.values(minSpace).some((value) => value > 0);
    return matchCatalog(entries, {...criteria, reuseAllowed: true, tools: useTools ? (selectedTools.length ? selectedTools : ["NONE"]) : []})
      .map((match) => match.entry)
      .filter((entry) => {
        if (!measured) return true;
        const space = entry.clearSpace;
        if (!space) return false;
        const entrance = entry.sketch.entrances[0];
        return space.widthMm >= minSpace.widthMm && space.depthMm >= minSpace.depthMm && space.heightMm >= minSpace.heightMm &&
          (minSpace.openingWidthMm === 0 || (entrance?.widthMm ?? 0) >= minSpace.openingWidthMm) &&
          (minSpace.openingHeightMm === 0 || (entrance?.heightMm ?? 0) >= minSpace.openingHeightMm);
      });
  }, [entries, criteria, useTools, selectedTools, minSpace]);
  const pricedIds = useMemo(() => {
    const rows = new Map<string, CatalogEntry["requiredMaterials"][number]>();
    for (const entry of candidates) for (const line of entry.requiredMaterials) {
      const key = line.priceKey ?? (line.materialId ? line.materialId + ":" + line.unit : null);
      if (key) rows.set(key, line);
    }
    return [...rows.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [candidates]);

  const results = useMemo(() => {
    const owned = useWorkshop ? workshop : emptyWorkshop;
    const order = {WITHIN: 0, UNKNOWN: 1, OVER: 2} as const;
    return candidates
      .map((entry) => {
        const estimate = budgetEstimate(entry, profile, owned, units);
        return {entry, estimate, fit: budgetFit(estimate, amount)};
      })
      .sort((a, b) => order[a.fit] - order[b.fit] || a.estimate.missingPriceCount - b.estimate.missingPriceCount || a.estimate.requiredPurchaseCost - b.estimate.requiredPurchaseCost || a.entry.slug.localeCompare(b.entry.slug));
  }, [candidates, profile, workshop, useWorkshop, units, amount]);

  const frontier = useMemo(()=>paretoFrontier(results.filter(r=>r.fit==="WITHIN").map(r=>({id:r.entry.slug,values:[r.estimate.requiredPurchaseCost,r.entry.sheetWaste,r.entry.buildTimeMinutes[1]]})),3),[results]);
  const format = (value: number) => formatMoney(value, profile.currency, locale);
  const bySlug = new Map(entries.map((entry) => [entry.slug, entry]));
  const within = results.filter((result) => result.fit === "WITHIN").length;

  return (
    <div className="budget-layout">
      <section className="budget-panel" aria-label={isSr ? "Budžet i cene" : "Budget and prices"}>
        {storageNotice&&<p role="status" className="warn-text">{storageNotice}</p>}
        <label>
          <span>{isSr ? "Valuta" : "Currency"}</span>
          <select value={profile.currency} onChange={(event) => {if(!Object.keys(profile.prices).length||window.confirm(isSr?"Promena valute briše aktivne cene. Nastaviti?":"Changing currency clears active prices. Continue?"))setProfile({version: 1, currency: isCurrency(event.target.value) ? event.target.value : profile.currency, prices: {}});}}>
            {currencies.map((currency) => <option key={currency} value={currency}>{currency}</option>)}
          </select>
        </label>
        <fieldset className="amount-presets">
          <legend>{isSr ? "Koliko možete da potrošite" : "How much you can spend"}</legend>
          {profile.currency === "RSD" && presetsRsd.map((preset) => (
            <button key={preset} type="button" className={amount === preset ? "preset-chip active" : "preset-chip"} aria-pressed={amount === preset} onClick={() => setAmount(preset)}>
              {preset === 0 ? (isSr ? "0 (besplatno)" : "0 (free)") : format(preset)}
            </button>
          ))}
          <label className="custom-amount">
            <span>{isSr ? "Iznos" : "Amount"}</span>
            <input type="number" min={0} step="any" inputMode="decimal" value={amount} onChange={(event) => setAmount(Math.max(0, Number(event.target.value) || 0))} />
          </label>
        </fieldset>
        <label>
          <span>{isSr ? "Broj skloništa" : "Number of shelters"}</span>
          <input type="number" min={1} max={50} value={units} onChange={(event) => setUnits(Math.min(50, Math.max(1, Math.round(Number(event.target.value)) || 1)))} />
        </label>
        <label>
          <span>{isSr ? "Životinja" : "Animal"}</span>
          <select value={criteria.animal} onChange={(event) => setCriteria((current) => ({...current, animal: event.target.value as "cat" | "dog"}))}>
            <option value="cat">{isSr ? "Mačka" : "Cat"}</option>
            <option value="dog">{isSr ? "Pas" : "Dog"}</option>
          </select>
        </label>
        {criteria.animal === "dog" && (
          <label>
            <span>{isSr ? "Veličina psa" : "Dog size"}</span>
            <select value={criteria.dogSize} onChange={(event) => setCriteria((current) => ({...current, dogSize: event.target.value as FinderV2Criteria["dogSize"]}))}>
              <option value="small">{isSr ? "Mali" : "Small"}</option>
              <option value="medium">{isSr ? "Srednji" : "Medium"}</option>
              <option value="large">{isSr ? "Veliki" : "Large"}</option>
            </select>
          </label>
        )}
        <label>
          <span>{isSr ? "Namena" : "Purpose"}</span>
          <select value={criteria.season} onChange={(event) => setCriteria((current) => ({...current, season: event.target.value as FinderV2Criteria["season"]}))}>
            <option value="ANY">{isSr ? "Bilo koja" : "Any"}</option>
            <option value="WINTER">{isSr ? "Zima" : "Winter"}</option>
            <option value="SUMMER">{isSr ? "Leto" : "Summer"}</option>
            <option value="RAIN">{isSr ? "Kiša" : "Rain"}</option>
            <option value="EMERGENCY">{isSr ? "Hitno" : "Emergency"}</option>
          </select>
        </label>
        <label className="check-line compact">
          <input type="checkbox" checked={useWorkshop} onChange={(event) => setUseWorkshop(event.target.checked)} />
          <span>{isSr ? "Oduzmi materijal iz „Moja radionica”" : "Subtract materials from “My workshop”"}</span>
        </label>

        <label>
          <span>{isSr ? "Mesto postavljanja" : "Placement"}</span>
          <select value={criteria.location} onChange={(event) => setCriteria((current) => ({...current, location: event.target.value as FinderV2Criteria["location"]}))}>
            <option value="EXPOSED">{isSr ? "Na otvorenom" : "Exposed"}</option>
            <option value="SHELTERED">{isSr ? "Zaklonjeno" : "Sheltered"}</option>
            <option value="COVERED">{isSr ? "Pod krovom" : "Under a roof"}</option>
          </select>
        </label>
        {criteria.animal === "cat" && <label><span>{isSr ? "Mačaka po skloništu" : "Cats per shelter"}</span><input type="number" min={1} max={8} value={criteria.count} onChange={(event) => setCriteria((current) => ({...current, count: Math.max(1, Math.min(8, Math.round(Number(event.target.value) || 1)))}))} /></label>}
        <fieldset>
          <legend>{isSr ? "Raspoloživi alati" : "Available tools"}</legend>
          <label className="check-line"><input type="checkbox" checked={useTools} onChange={(event) => setUseTools(event.target.checked)} />{isSr ? "Ograniči na izabrane alate" : "Restrict to selected tools"}</label>
          {useTools && tools.map((tool) => <label key={tool} className="check-line"><input type="checkbox" checked={selectedTools.includes(tool)} onChange={(event) => setSelectedTools((current) => event.target.checked ? [...current, tool] : current.filter((item) => item !== tool))} />{taxonomyLabel("tool", tool, locale)}</label>)}
        </fieldset>
        <fieldset>
          <legend>{isSr ? "Minimalne slobodne mere prema životinji (mm)" : "Minimum clear dimensions for the animal (mm)"}</legend>
          <p className="field-help">{isSr ? "Izmerite prostor potreban za stajanje, okretanje i ležanje, sa rezervom za posteljinu, i potreban otvor. Nula ne ograničava meru. Modeli sa nepoznatim unutrašnjim merama se izostavljaju kada koristite filter. Ovo nije potvrda bezbednosti." : "Measure space needed to stand, turn and lie down, allowing for bedding, and the required opening. Zero leaves a dimension unrestricted. Unknown clear dimensions are excluded when filtering. This is not safety certification."}</p>
          {([["widthMm","Širina komore","Chamber width"],["depthMm","Dubina","Depth"],["heightMm","Najniža visina","Minimum height"],["openingWidthMm","Širina ulaza","Opening width"],["openingHeightMm","Visina ulaza","Opening height"]] as const).map(([key,sr,en]) => <label key={key}><span>{isSr ? sr : en}</span><input type="number" min={0} max={5000} value={minSpace[key]} onChange={(event) => setMinSpace((current) => ({...current, [key]: Math.min(5000, Math.max(0, Number(event.target.value) || 0))}))} /></label>)}
        </fieldset>
        <details className="budget-panel"><summary>{isSr?"Pareto poređenje u okviru budžeta":"Pareto comparison within budget"}</summary>
          <p>{isSr?"Prikazuje nedominirane modele među rezultatima koji imaju kompletnu cenu, procenu otpada ploča i gornju plansku procenu vremena. Sva tri kriterijuma se minimizuju; modeli sa nepoznatim vrednostima se izostavljaju. Otpad je po originalnom rasporedu, vreme nije izmereno.":"Shows non-dominated models among within-budget results with complete prices, sheet waste and upper planning time. All three objectives are minimized; unknown values are excluded. Waste refers to the original layout, time is not measured."}</p>
          <p>{isSr?"Izostavljeno zbog nepoznatih podataka":"Excluded for unknown values"}: {frontier.excluded.length}</p>
          <ul>{results.filter(r=>frontier.frontier.includes(r.entry.slug)).map(r=><li key={r.entry.slug}><Link href={{pathname:"/models/[slug]",params:{slug:r.entry.slug}}}>{isSr?r.entry.nameSr:r.entry.nameEn}</Link> · {format(r.estimate.requiredPurchaseCost)} · {formatDecimal(((r.entry.sheetWaste??0)*100), 1, locale)}% · {r.entry.buildTimeMinutes[1]} min</li>)}</ul>
          {!frontier.frontier.length&&<p>{isSr?"Nema kompletno uporedivih modela u budžetu.":"No fully comparable models within budget."}</p>}
        </details>
        <RegionalPrices locale={locale} profile={profile} onLoad={setProfile} />
        <details className="price-editor">
          <summary>{isSr ? `Moje cene (${Object.keys(profile.prices).length} uneto)` : `My prices (${Object.keys(profile.prices).length} entered)`}</summary>
          <p className="field-help">{isSr ? "Unesite cene koje stvarno plaćate. Šapice ne izmišlja tržišne cene; prazno polje znači da cena nije poznata." : "Enter the prices you actually pay. Šapice does not invent market prices; an empty field means the price is unknown."}</p>
          {pricedIds.map(([id, line]) => (
            <label key={id} className="price-row">
              <span>{isSr ? line.labelSr : line.labelEn} <small>/ {unitLabel(line.unit, locale)}</small></span>
              <input type="number" min={0} step="any" inputMode="decimal" value={profile.prices[id] ?? (line.unit !== "SHEET" && line.materialId ? profile.prices[line.materialId] : undefined) ?? ""} placeholder="?"
                onChange={(event) => {
                  const raw = event.target.value;
                  setProfile((current) => {
                    const prices = {...current.prices};
                    if (line.materialId && line.unit !== "SHEET") delete prices[line.materialId];
                    if (raw === "" || !Number.isFinite(Number(raw))) delete prices[id];
                    else prices[id] = Math.min(1e9, Math.max(0, Number(raw)));
                    return {...current, prices};
                  });
                }} />
            </label>
          ))}
          <button type="button" className="finder-reset" onClick={() => {if(window.confirm(isSr?"Obrisati sve aktivne cene?":"Clear all active prices?"))setProfile((current) => ({...current, prices: {}}));}}>{isSr ? "Obriši moje cene" : "Clear my prices"}</button>
        </details>
      </section>

      <section>
        <p className="result-summary" role="status" aria-live="polite">
          <strong>{within}</strong> {isSr ? `modela staje u ${format(amount)}` : `models fit within ${format(amount)}`}
          {" · "}{results.filter((result) => result.fit === "UNKNOWN").length} {isSr ? "bez dovoljno cena" : "without enough prices"}
        </p>
        {results.length === 0 && <p>{isSr ? "Nema modela koji zadovoljavaju sve uslove. Proverite mere, alate i mesto postavljanja." : "No models satisfy all constraints. Review dimensions, tools and placement."}</p>}
        <div className="budget-results">
          {results.map(({entry, estimate, fit}) => {
            const next = upgrades[entry.slug];
            return (
              <article key={entry.id} className={`budget-result fit-${fit.toLowerCase()}`}>
                <header>
                  <DesignClassTag designClass={entry.designClass} locale={locale} />
                  <Link href={{pathname: "/models/[slug]", params: {slug: entry.slug}}}>{isSr ? entry.nameSr : entry.nameEn}</Link>
                  <span className={`fit-badge fit-${fit.toLowerCase()}`}>
                    {fit === "WITHIN" ? (isSr ? "Staje u budžet" : "Within budget") : fit === "OVER" ? (isSr ? "Preko budžeta" : "Over budget") : (isSr ? `${pricesWordSr(estimate.missingPriceCount) === "cene" ? "Nedostaju" : "Nedostaje"} ${estimate.missingPriceCount} ${pricesWordSr(estimate.missingPriceCount)}` : `${estimate.missingPriceCount} prices missing`)}
                  </span>
                </header>
                <dl className="budget-figures">
                  <div><dt>{isSr ? "Za kupovinu" : "Purchase cost"}</dt><dd>{estimate.complete ? format(estimate.requiredPurchaseCost) : `≥ ${format(estimate.requiredPurchaseCost)}`}</dd></div>
                  <div><dt>{isSr ? "Po skloništu" : "Per shelter"}</dt><dd>{estimate.costPerShelter === null ? "?" : format(estimate.costPerShelter)}</dd></div>
                  <div><dt>{isSr ? "Po životinji" : "Per animal"}</dt><dd>{estimate.costPerAnimal === null ? "?" : format(estimate.costPerAnimal)}</dd></div>
                  <div><dt>{isSr ? "Vrednost vašeg materijala (nije uračunata)" : "Value of your material (not counted)"}</dt><dd>{format(estimate.ownedValueIgnored)}</dd></div>
                  <div><dt>{isSr ? "Otpad ploča (plan)" : "Sheet waste (plan)"}</dt><dd>{entry.sheetWaste === null ? "–" : `${Math.round(entry.sheetWaste * 100)}%`}</dd></div>
                  <div><dt>{isSr ? "Klasa troška" : "Cost class"}</dt><dd>{taxonomyLabel("budgetClass", entry.budgetClass, locale)}</dd></div>
                </dl>
                {next && (
                  <p className="budget-upgrade">
                    {isSr ? "Sledeći korak: " : "Next step: "}
                    {next.to ? <Link href={{pathname: "/models/[slug]", params: {slug: next.to}}}>{isSr ? next.nameSr : next.nameEn}</Link> : (isSr ? next.nameSr : next.nameEn)}
                  </p>
                )}
                {!!next?.stages?.length && <details>
                  <summary>{isSr ? "Faze nadogradnje i budžeti" : "Upgrade stages and budgets"}</summary>
                  <p className="field-help">{isSr ? "Svaka faza je cena zasebnog novog plana za isti broj kućica, bez oduzimanja delova prethodne faze. Ponovna upotreba se proverava ručno." : "Each phase prices a separate new plan for the same number of shelters, without subtracting parts from earlier stages. Verify reuse manually."}</p>
                  <ol>{next.stages.map((slug) => {
                    const target = bySlug.get(slug);
                    if (!target) return null;
                    const cost = budgetEstimate(target, profile, emptyWorkshop, units);
                    return <li key={slug}><Link href={{pathname: "/models/[slug]", params: {slug}}}>{isSr ? target.nameSr : target.nameEn}</Link> · {cost.complete ? format(cost.requiredPurchaseCost) : (isSr ? "nepotpune cene" : "incomplete prices")}</li>;
                  })}</ol>
                </details>}
              </article>
            );
          })}
        </div>
        <p className="metric-disclaimer">
          {isSr
            ? "Iznosi su zbir vaših cena puta količine iz modela. Dostava, alat, rad i porezi nisu uključeni. Proverite format ploče. Zalihe punih ploča oduzimaju se samo ako odgovaraju debljina i format u Mojoj radionici; ostaci se proveravaju odvojeno. Za prodaju na pakovanje proverite minimalnu količinu kod dobavljača. Promena valute briše aktivne cene; prethodno sačuvajte regionalni profil. Ako je materijal već vaš, njegova cena se ne dodaje kupovini, ali se prikazuje odvojeno."
            : "Amounts are your prices times the model quantities. Delivery, tools, labour and taxes are not included. Verify sheet format. Full sheets are deducted only when their thickness and format match My workshop; offcuts are checked separately. Verify minimum order quantities for packaged products. Changing currency clears active prices; save a regional profile first. Material you already own is not added to the purchase but is shown separately."}
        </p>
      </section>
    </div>
  );
}
