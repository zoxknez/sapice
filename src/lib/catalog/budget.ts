import type {CatalogEntry} from "@/lib/catalog/entries";
import type {Workshop} from "@/lib/catalog/inventory";

/**
 * Budget estimates are computed only from prices the user enters. Šapice never ships "current"
 * market prices. A missing price makes the estimate incomplete instead of being guessed.
 */
export type PriceProfile = {
  version: 1;
  currency: "RSD" | "EUR" | "USD" | "GBP";
  /** Price per inventory unit of a library material. */
  prices: Record<string, number>;
};

export const emptyPriceProfile: PriceProfile = {version: 1, currency: "RSD", prices: {}};
export const priceProfileStorageKey = "sapice:prices:v1";

export function parsePriceProfile(raw: unknown): PriceProfile {
  if (!raw || typeof raw !== "object") return emptyPriceProfile;
  const value = raw as Partial<PriceProfile>;
  if (value.version !== 1 || typeof value.prices !== "object" || !value.prices || Array.isArray(value.prices)) return emptyPriceProfile;
  const currency = value.currency === "EUR" || value.currency === "USD" || value.currency === "GBP" ? value.currency : "RSD";
  const prices: Record<string, number> = {};
  for (const [id, price] of Object.entries(value.prices).slice(0,1000)) {
    if (typeof price === "number" && Number.isFinite(price) && price >= 0 && price<=1e9 && /^[a-zA-Z0-9_:-]{1,160}$/.test(id) && !["__proto__","constructor","prototype"].includes(id)) prices[id] = price;
  }
  return {version: 1, currency, prices};
}

export type BudgetLine = {
  materialId: string | null;
  labelSr: string;
  labelEn: string;
  required: number;
  owned: number;
  toBuy: number;
  unitPrice: number | null;
  purchaseCost: number | null;
  /** Market value of owned material, shown separately and never added to the purchase cost. */
  ownedValueIgnored: number | null;
};

export type BudgetEstimate = {
  lines: BudgetLine[];
  requiredPurchaseCost: number;
  ownedValueIgnored: number;
  missingPriceCount: number;
  complete: boolean;
  costPerShelter: number | null;
  costPerAnimal: number | null;
};

const round2 = (value: number) => Math.round(value * 100) / 100;

export function budgetEstimate(entry: CatalogEntry, profile: PriceProfile, workshop: Workshop, units = 1): BudgetEstimate {
  const validUnits=Number.isInteger(units)&&units>=1&&units<=1000;
  if(!validUnits)return {lines:[],requiredPurchaseCost:0,ownedValueIgnored:0,missingPriceCount:entry.requiredMaterials.length,complete:false,costPerShelter:null,costPerAnimal:null};
  // Consume a shared inventory balance: repeated BOM lines must not reuse the same stock.
  const available = new Map<string, number>();
  const stockKey = (id: string, thickness: number, width: number, height: number) => [id,"SHEET",thickness,Math.min(width,height),Math.max(width,height)].join(":");
  for (const item of workshop.items) {
    if(item.unit==="SHEET"&&(![item.thicknessMm,item.stockWidthMm,item.stockHeightMm].every(n=>typeof n==="number"&&Number.isFinite(n)&&n>0)))continue;
    const key = item.unit === "SHEET" && item.thicknessMm && item.stockWidthMm && item.stockHeightMm ? stockKey(item.materialId,item.thicknessMm,item.stockWidthMm,item.stockHeightMm) : item.materialId + ":" + item.unit;
    if (Number.isFinite(item.quantity) && item.quantity >= 0) available.set(key, (available.get(key) ?? 0) + (item.unit==="SHEET"?Math.floor(item.quantity):item.quantity));
  }
  const lines: BudgetLine[] = entry.requiredMaterials.map((material) => {
    const required = round2(material.quantity * units);
    const key = !material.materialId ? null : material.stock ? stockKey(material.materialId,material.stock.thicknessMm,material.stock.widthMm,material.stock.heightMm) : material.unit === "SHEET" ? null : material.materialId + ":" + material.unit;
    const remaining = key ? available.get(key) ?? 0 : 0;
    const owned = Math.min(required, material.unit === "SHEET" ? Math.floor(remaining) : remaining);
    if (key) available.set(key, round2(remaining - owned));
    const toBuy = round2(Math.max(0, required - owned));
    const quoted = material.priceKey ? profile.prices[material.priceKey] : material.materialId ? profile.prices[material.materialId + ":" + material.unit] : undefined;
    const legacy = material.materialId ? profile.prices[material.materialId] : undefined;
    // Legacy generic prices are allowed only when the model uses a single unit for this material.
    const singleUnit = entry.requiredMaterials.every((line) => line.materialId !== material.materialId || line.unit === material.unit);
    const candidate = quoted ?? (singleUnit && !(material.unit === "SHEET" && material.priceKey) ? legacy : undefined);
    const unitPrice = typeof candidate === "number" && Number.isFinite(candidate) && candidate >= 0 && candidate<=1e9 ? candidate : null;
    return {
      materialId: material.materialId,
      labelSr: material.labelSr,
      labelEn: material.labelEn,
      required,
      owned,
      toBuy,
      unitPrice,
      purchaseCost: toBuy === 0 ? 0 : unitPrice === null ? null : round2(toBuy * unitPrice),
      ownedValueIgnored: unitPrice === null ? null : round2(owned * unitPrice)
    };
  });
  const missingPriceCount = lines.filter((line) => line.purchaseCost === null).length;
  const requiredPurchaseCost = round2(lines.reduce((sum, line) => sum + (line.purchaseCost ?? 0), 0));
  const complete = missingPriceCount === 0;
  return {
    lines,
    requiredPurchaseCost,
    ownedValueIgnored: round2(lines.reduce((sum, line) => sum + (line.ownedValueIgnored ?? 0), 0)),
    missingPriceCount,
    complete,
    costPerShelter: complete ? round2(requiredPurchaseCost / units) : null,
    costPerAnimal: complete ? round2(requiredPurchaseCost / (units * Math.max(1, entry.capacity.recommended))) : null
  };
}

export type BudgetFit = "WITHIN" | "OVER" | "UNKNOWN";

export function budgetFit(estimate: BudgetEstimate, amount: number): BudgetFit {
  if (!Number.isFinite(amount)||amount<0)return "UNKNOWN";
  if (estimate.requiredPurchaseCost > amount) return "OVER";
  if (!estimate.complete) return "UNKNOWN";
  return "WITHIN";
}
