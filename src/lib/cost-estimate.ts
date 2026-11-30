import {parsePriceProfile} from "@/lib/catalog/budget";
import type {CostLine} from "@/lib/costing";
import type {Currency} from "@/lib/currency";

export type CostDraft = {currency: Currency; prices: Record<string, number>};

/**
 * Per-model price draft stored in the browser. Anything that is not a known currency or a finite,
 * non-negative price is discarded instead of crashing the page or poisoning the total.
 */
export function parseCostDraft(raw: unknown): CostDraft {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {currency: "RSD", prices: {}};
  const {currency, prices} = parsePriceProfile({...(raw as object), version: 1});
  return {currency, prices};
}

export type CostEstimate = {
  /** Sum of the lines that have a user price. */
  pricedTotal: number;
  pricedCount: number;
  missingCount: number;
  /** True only when every line has a user price (0 is a valid price, e.g. reused material). */
  complete: boolean;
  /** Per line cost, or null when the price is unknown. */
  lineTotals: (number | null)[];
};

export function estimateCostLines(lines: readonly CostLine[], prices: Readonly<Record<string, number>>): CostEstimate {
  const lineTotals = lines.map((line) =>
    Object.hasOwn(prices, line.id) && Number.isFinite(prices[line.id]) ? line.quantity * prices[line.id] : null
  );
  const pricedCount = lineTotals.filter((total) => total !== null).length;
  const pricedTotal = lineTotals.reduce<number>((sum, total) => sum + (total ?? 0), 0);
  return {
    pricedTotal,
    pricedCount,
    missingCount: lines.length - pricedCount,
    complete: lines.length > 0 && pricedCount === lines.length,
    lineTotals
  };
}
