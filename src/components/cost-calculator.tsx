"use client";

import {useEffect, useState} from "react";
import type {AppLocale} from "@/i18n/routing";
import type {CostLine} from "@/lib/costing";
import {costLineCopy} from "@/lib/model-presentation";
import {estimateCostLines, parseCostDraft} from "@/lib/cost-estimate";
import {currencies, formatMoney, isCurrency, type Currency} from "@/lib/currency";
import {formatDecimal} from "@/lib/number-format";

type PriceMap = Record<string, number>;
const MAX_UNIT_PRICE = 1e9;

function unitLabel(unit: "sheet" | "m2" | "m" | "item", locale: AppLocale, quantity: number) {
  if (unit === "sheet") {
    if (locale === "en") return quantity === 1 ? "sheet" : "sheets";
    return serbianCountLabel(quantity, "ploča", "ploče", "ploča");
  }
  if (unit === "m2") return "m²";
  if (unit === "m") return "m";
  if (locale === "en") return quantity === 1 ? "item" : "items";
  return serbianCountLabel(quantity, "stavka", "stavke", "stavki");
}

function serbianCountLabel(quantity: number, singular: string, paucal: string, plural: string) {
  const count = Math.round(Math.abs(quantity));
  const lastTwo = count % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return plural;
  const lastDigit = count % 10;
  if (lastDigit === 1) return singular;
  if (lastDigit >= 2 && lastDigit <= 4) return paucal;
  return plural;
}

export function CostCalculator({
  modelId,
  lines,
  locale
}: {
  modelId: string;
  lines: CostLine[];
  locale: AppLocale;
}) {
  const isSr = locale === "sr";
  const [currency, setCurrency] = useState<Currency>("RSD");
  const [prices, setPrices] = useState<PriceMap>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(`sapice:cost:${modelId}`);
        if (raw) {
          const draft = parseCostDraft(JSON.parse(raw));
          setCurrency(draft.currency);
          setPrices(draft.prices);
        }
      } catch {
        // Unreadable storage or an invalid local draft is ignored.
      }
      setHydrated(true);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [modelId]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        `sapice:cost:${modelId}`,
        JSON.stringify({currency, prices})
      );
    } catch {
      // Private mode or full storage: the estimate still works for this visit.
    }
  }, [currency, prices, modelId, hydrated]);

  const estimate = estimateCostLines(lines, prices);
  const {pricedCount, missingCount, pricedTotal, complete} = estimate;
  const pricedPercent = lines.length === 0 ? 0 : Math.round((pricedCount / lines.length) * 100);
  const money = (value: number) => formatMoney(value, currency, locale);
  const quantityFormat = (line: CostLine) => formatDecimal(line.quantity, line.unit === "item" || line.unit === "sheet" ? 0 : 2, locale);
  const totalLabel = complete
    ? (isSr ? "Procena na osnovu unetih cena" : "Estimate from entered prices")
    : pricedCount === 0
      ? (isSr ? "Procena nije moguća bez cena" : "No estimate without prices")
      : (isSr ? `Delimična procena — bez cene: ${missingCount} / ${lines.length}` : `Partial estimate — unpriced: ${missingCount} / ${lines.length}`);

  return (
    <section className="section cost-section" id="cost">
      <div className="shell">
        <div className="section-heading">
          <div>
            <span className="kicker">{isSr ? "Lokalne cene materijala" : "Local price profile"}</span>
            <h2>{isSr ? "Troškovnik" : "Cost estimate"}</h2>
          </div>
          <p>
            {isSr
              ? "Količine dolaze iz modela. Cene nisu izmišljene: unesite ono što stvarno plaćate lokalno, a procena se čuva samo u vašem pregledaču."
              : "Quantities come from the model. Prices are not fabricated: enter what you actually pay locally and the estimate stays in your browser."}
          </p>
        </div>

        <div className="cost-toolbar">
          <label>
            <span>{isSr ? "Valuta" : "Currency"}</span>
            <select
              value={currency}
              aria-describedby="cost-currency-note"
              onChange={(event) => {
                const next = event.target.value;
                if (!isCurrency(next)) return;
                if (Object.keys(prices).length > 0 && !window.confirm(isSr ? "Promena valute briše unete cene. Nastaviti?" : "Changing currency clears entered prices. Continue?")) return;
                setCurrency(next);
                setPrices({});
              }}
            >
              {currencies.map((code) => <option key={code} value={code}>{code}</option>)}
            </select>
          </label>
          <div className="cost-progress" role="status" aria-live="polite">
            <span>
              {isSr
                ? `Unete cene: ${pricedCount} / ${lines.length}`
                : `Prices entered: ${pricedCount} / ${lines.length}`}
            </span>
            <span className="cost-progress-track" aria-hidden="true">
              <span style={{width: `${pricedPercent}%`}} />
            </span>
          </div>
          <button type="button" onClick={() => setPrices({})} disabled={Object.keys(prices).length === 0}>
            {isSr ? "Obriši moje cene" : "Clear my prices"}
          </button>
        </div>

        <p className="cost-disclaimer cost-currency-note" id="cost-currency-note">
          {isSr
            ? "Cene se ne preračunavaju između valuta, zato promena valute briše unete cene."
            : "Prices are never converted between currencies, so changing the currency clears entered prices."}
        </p>

        <div className="cost-table">
          {lines.map((line, index) => {
            const copy = costLineCopy(line, locale);
            const lineTotal = estimate.lineTotals[index];
            const share = lineTotal !== null && pricedTotal > 0 ? lineTotal / pricedTotal : 0;
            return (
              <div className={lineTotal !== null ? "cost-row priced" : "cost-row"} key={line.id}>
                <div>
                  <strong>{copy.label}</strong>
                  <small>{copy.note}</small>
                </div>
                <span className="cost-qty">
                  {quantityFormat(line)} {unitLabel(line.unit, locale, line.quantity)}
                </span>
                <label>
                  <span>{isSr ? "Cena po jedinici" : "Unit price"}</span>
                  <div className="price-input">
                    <input
                      inputMode="decimal"
                      type="number"
                      min="0"
                      max={MAX_UNIT_PRICE}
                      step="any"
                      value={prices[line.id] ?? ""}
                      placeholder="0"
                      onChange={(event) => {
                        const raw = event.target.value;
                        setPrices((current) => {
                          const next = {...current};
                          const value = Number(raw);
                          if (raw === "" || !Number.isFinite(value)) delete next[line.id];
                          else next[line.id] = Math.min(MAX_UNIT_PRICE, Math.max(0, value));
                          return next;
                        });
                      }}
                    />
                    <span>{currency}</span>
                  </div>
                </label>
                <strong className="cost-line-total">
                  {lineTotal === null
                    ? <span className="cost-unknown">{isSr ? "Cena nije uneta" : "Price not entered"}</span>
                    : money(lineTotal)}
                  {share > 0 && (
                    <span className="cost-share" aria-label={isSr ? `${Math.round(share * 100)}% ukupne procene` : `${Math.round(share * 100)}% of the estimate`}>
                      <span style={{width: `${Math.max(2, share * 100)}%`}} />
                    </span>
                  )}
                </strong>
              </div>
            );
          })}
        </div>

        <div className="cost-total">
          <span>{totalLabel}</span>
          <strong>{pricedCount === 0 ? (isSr ? "Nepoznato" : "Unknown") : money(pricedTotal)}</strong>
        </div>
        <p className="cost-disclaimer">
          {isSr
            ? "Količine za ploče, XPS, ram i okov dolaze iz kompajlera. Troškovnik ne uključuje dostavu, alat, rad, lokalne poreze ni nepredviđene gubitke izvan navedenih rezervi. Privremene stavke i stavke vezane za konkretan proizvod ostaju jasno označene."
            : "Sheet, XPS, framing and hardware quantities come from the compiler. The estimate still excludes delivery, tools, labor, local taxes and unforeseen losses beyond the stated allowances. PROVISIONAL and product-specific items remain explicitly labeled."}
        </p>
      </div>
    </section>
  );
}
