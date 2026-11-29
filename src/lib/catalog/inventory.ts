import type {CatalogEntry, RequiredMaterial} from "@/lib/catalog/entries";
import type {BomUnit} from "@/lib/practical/compiler";
import {fitPartsOnOffcuts, type NestablePart, type StockPiece} from "@/lib/nesting";
import {tools, type Tool} from "@/lib/catalog/taxonomy-core";
const validUnits=new Set<string>(["SHEET","PIECE","LINEAR_M","AREA_M2","BALE","PACK"]);

/**
 * "Moja radionica" (My workshop): what the user already owns. Stored locally in the browser first.
 * Quantities are in the material's inventory unit. Offcuts are optional rectangular pieces of a
 * sheet material, checked with the deterministic offcut fitter.
 */
export type InventoryItem = {
  materialId: string;
  quantity: number;
  unit: BomUnit;
  offcuts: Array<{widthMm: number; heightMm: number}>;
  /** Optional verified full-sheet specification; old inventories remain unknown. */
  thicknessMm?: number;
  stockWidthMm?: number;
  stockHeightMm?: number;
};

export type Workshop = {
  version: 1;
  items: InventoryItem[];
  tools: Tool[];
};

export const emptyWorkshop: Workshop = {version: 1, items: [], tools: []};
export const workshopStorageKey = "sapice:workshop:v1";

export function parseWorkshop(raw: unknown): Workshop {
  if (!raw || typeof raw !== "object") return emptyWorkshop;
  const value = raw as Partial<Workshop>;
  if (value.version !== 1 || !Array.isArray(value.items) || !Array.isArray(value.tools)) return emptyWorkshop;
  return {
    version: 1,
    items: value.items.slice(0,500)
      .filter((item): item is InventoryItem => Boolean(item) && typeof item.materialId === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(item.materialId) && typeof item.quantity === "number" && Number.isFinite(item.quantity) && item.quantity >= 0 && item.quantity<=1e6 && validUnits.has(item.unit))
      .map((item) => ({
        materialId: item.materialId,
        quantity: item.quantity,
        unit: item.unit,
        ...(Number.isFinite(item.thicknessMm) && (item.thicknessMm ?? 0) > 0 && (item.thicknessMm ?? 0)<=10000 ? {thicknessMm: item.thicknessMm} : {}),
        ...(Number.isFinite(item.stockWidthMm) && (item.stockWidthMm ?? 0) > 0 && (item.stockWidthMm ?? 0)<=10000 ? {stockWidthMm: item.stockWidthMm} : {}),
        ...(Number.isFinite(item.stockHeightMm) && (item.stockHeightMm ?? 0) > 0 && (item.stockHeightMm ?? 0)<=10000 ? {stockHeightMm: item.stockHeightMm} : {}),
        offcuts: Array.isArray(item.offcuts)
          ? item.offcuts.slice(0,300).filter((cut) => cut && [cut.widthMm,cut.heightMm].every(n=>Number.isFinite(n)&&n>0&&n<=10000)).map((cut) => ({widthMm: cut.widthMm, heightMm: cut.heightMm}))
          : []
      })),
    tools: [...new Set(value.tools.slice(0,40).filter((tool): tool is Tool => (tool === "NONE" || tools.some(value => value === tool))))]
  };
}

export type InventoryLineStatus = "OWNED" | "PARTIAL" | "BUY" | "OFFCUTS_FIT" | "OFFCUTS_SHORT" | "CHECK_MANUALLY" | "NOT_IN_LIBRARY";

export type InventoryLine = {
  required: RequiredMaterial;
  ownedQuantity: number;
  toBuy: number | null;
  status: InventoryLineStatus;
};

export type InventoryReport = {
  lines: InventoryLine[];
  missingTools: Tool[];
  ownedLineCount: number;
  buyLineCount: number;
  /** Everything needed is confirmed owned; unknown lines are not treated as owned. */
  fullyOwned: boolean;
};

const roundQty = (value: number) => Math.round(value * 100) / 100;

function toolOwned(tool: Tool, owned: Tool[]) {
  return tool === "NONE" || owned.includes("WORKSHOP") || owned.includes(tool) || (tool === "SCREWDRIVER" && owned.includes("DRILL"));
}

/**
 * Compares a model's required materials with the workshop. Parts for offcut checks are passed
 * separately because only the server-compiled cut list knows their exact sizes.
 */
export function inventoryReport(
  entry: CatalogEntry,
  workshop: Workshop,
  partsByMaterial: Record<string, NestablePart[]> = {}
): InventoryReport {
  const stock=workshop.items.map((item,index)=>({...item,index,remaining:Number.isFinite(item.quantity)&&item.quantity>=0?item.quantity:0,offcutsUsed:false}));
  const lines: InventoryLine[] = entry.requiredMaterials.map(required=>{
    if(!required.materialId)return {required,ownedQuantity:0,toBuy:null,status:"NOT_IN_LIBRARY"};
    const matching=stock.filter(i=>i.materialId===required.materialId);
    const compatible=matching.filter(i=>i.unit===required.unit&&(required.unit!=="SHEET"||!!required.stock&&i.thicknessMm===required.stock.thicknessMm&&Math.min(i.stockWidthMm??0,i.stockHeightMm??0)===Math.min(required.stock.widthMm,required.stock.heightMm)&&Math.max(i.stockWidthMm??0,i.stockHeightMm??0)===Math.max(required.stock.widthMm,required.stock.heightMm)));
    let left=required.quantity;
    for(const item of compatible){
      const consumed=Math.min(left,required.unit==="SHEET"?Math.floor(item.remaining):item.remaining);
      item.remaining=roundQty(item.remaining-consumed);left=roundQty(left-consumed);
    }
    const ownedQuantity=roundQty(required.quantity-left);
    if(left===0)return {required,ownedQuantity,toBuy:0,status:"OWNED"};
    if(required.unit==="SHEET"&&required.stock){
      const thickness=required.stock.thicknessMm;
      const eligible=matching.filter(i=>i.unit==="SHEET"&&i.thicknessMm===thickness&&!i.offcutsUsed&&i.offcuts.length);
      const parts=partsByMaterial[required.materialId+":"+thickness];
      const uniqueGroup=entry.requiredMaterials.filter(p=>p.materialId===required.materialId&&p.unit==="SHEET"&&p.stock?.thicknessMm===thickness).length===1;
      if(eligible.length&&parts?.length&&uniqueGroup){
        const pieces=eligible.flatMap(i=>i.offcuts.filter(c=>[c.widthMm,c.heightMm].every(n=>Number.isFinite(n)&&n>20&&n<=10000)).map((c,j):StockPiece=>({id:i.index+"-"+j,widthMm:c.widthMm-20,heightMm:c.heightMm-20})));
        const fit=fitPartsOnOffcuts(parts,pieces,{kerfMm:3});
        if(fit.allPlaced){eligible.forEach(i=>{i.offcutsUsed=true;});return {required,ownedQuantity,toBuy:0,status:"OFFCUTS_FIT"};}
      }
      if(matching.some(i=>i.unit!=="SHEET"||i.thicknessMm===undefined||i.stockWidthMm===undefined||i.stockHeightMm===undefined||i.offcuts.length>0))return {required,ownedQuantity,toBuy:null,status:"CHECK_MANUALLY"};
    }
    if(required.unit==="SHEET"&&!required.stock&&matching.length)return {required,ownedQuantity:0,toBuy:null,status:"CHECK_MANUALLY"};
    if(matching.some(i=>i.unit!==required.unit))return {required,ownedQuantity,toBuy:null,status:"CHECK_MANUALLY"};
    return {required,ownedQuantity,toBuy:left,status:ownedQuantity>0?"PARTIAL":"BUY"};
  });
  const missingTools = entry.tools.filter((tool) => !toolOwned(tool, workshop.tools));
  const relevant = lines.filter((line) => line.status !== "NOT_IN_LIBRARY");
  return {
    lines,
    missingTools,
    ownedLineCount: relevant.filter((line) => line.status === "OWNED" || line.status === "OFFCUTS_FIT").length,
    buyLineCount: lines.filter((line) => line.status === "BUY" || line.status === "PARTIAL" || line.status === "OFFCUTS_SHORT" || line.status === "CHECK_MANUALLY" || line.status === "NOT_IN_LIBRARY").length,
    fullyOwned: lines.length > 0 && lines.every((line) => line.status === "OWNED" || line.status === "OFFCUTS_FIT")
  };
}

export function ownedMaterialIds(workshop: Workshop) {
  return workshop.items.filter((item) => item.quantity > 0 || item.offcuts.length > 0).map((item) => item.materialId);
}
