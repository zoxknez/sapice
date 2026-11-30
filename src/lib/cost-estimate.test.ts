import {describe, expect, it} from "vitest";
import type {CostLine} from "@/lib/costing";
import {estimateCostLines, parseCostDraft} from "@/lib/cost-estimate";
import {formatMoney, isCurrency} from "@/lib/currency";

const line = (id: string, quantity: number): CostLine => ({
  id, quantity, unit: "item", labelSr: id, labelEn: id, noteSr: "", noteEn: ""
});

describe("cost draft parsing", () => {
  it("drops unknown currencies instead of letting Intl throw", () => {
    expect(parseCostDraft({currency: "XYZ", prices: {a: 5}})).toEqual({currency: "RSD", prices: {a: 5}});
    expect(() => formatMoney(1, parseCostDraft({currency: "XYZ"}).currency, "sr")).not.toThrow();
  });

  it("keeps only finite, non-negative prices with safe ids", () => {
    const draft = parseCostDraft({
      currency: "EUR",
      prices: {ok: 2.5, zero: 0, negative: -1, text: "7", nan: Number.NaN, huge: 1e12, "bad id": 3, __proto__: 1}
    });
    expect(draft).toEqual({currency: "EUR", prices: {ok: 2.5, zero: 0}});
  });

  it("returns an empty draft for corrupt values", () => {
    for (const raw of [null, "x", 3, [], {prices: []}]) {
      expect(parseCostDraft(raw)).toEqual({currency: "RSD", prices: {}});
    }
  });

  it("accepts only the supported currencies", () => {
    expect(["RSD", "EUR", "USD", "GBP"].every(isCurrency)).toBe(true);
    expect(isCurrency("rsd")).toBe(false);
  });
});

describe("cost estimate", () => {
  const lines = [line("a", 2), line("b", 3), line("c", 1)];

  it("keeps missing prices unknown instead of treating them as zero", () => {
    const estimate = estimateCostLines(lines, {a: 10});
    expect(estimate.lineTotals).toEqual([20, null, null]);
    expect(estimate).toMatchObject({pricedTotal: 20, pricedCount: 1, missingCount: 2, complete: false});
  });

  it("counts an explicit zero price as known", () => {
    const estimate = estimateCostLines(lines, {a: 10, b: 0, c: 4});
    expect(estimate).toMatchObject({pricedTotal: 24, pricedCount: 3, missingCount: 0, complete: true});
  });

  it("never reports an empty bill of materials as complete", () => {
    expect(estimateCostLines([], {}).complete).toBe(false);
  });
});

describe("money formatting", () => {
  it("uses locale separators and no minor units for RSD", () => {
    expect(formatMoney(1234.56, "RSD", "sr")).toMatch(/1\.235/);
    expect(formatMoney(1234.5, "EUR", "en")).toBe("€1,234.50");
  });
});
