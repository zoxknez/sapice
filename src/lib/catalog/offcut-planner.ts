import {auditLayout} from "@/lib/layout-audit";
import {fitPartsOnOffcuts,packCutParts,type NestablePart,type StockPiece,type OffcutFitResult,type PackedSheet} from "@/lib/nesting";
export type TypedOffcut=StockPiece&{materialId:string;thicknessMm:number};
export type StockGroup={materialId:string;thicknessMm:number;stockWidthMm:number;stockHeightMm:number;parts:NestablePart[]};
export type OffcutPlan={fit:OffcutFitResult;sheets:PackedSheet[];baselineSheets:number;usedOffcuts:number};
/** Exact material/thickness matching. Multiple stock groups must be planned separately.
 * Compares feasible remaining-stock layout with original layout; no global optimum claim.
 * 2D rectangular bounds, kerf and trimming allowance, no grain/defect inspection.
 */
export function planOffcutGroup(group:StockGroup,offcuts:readonly TypedOffcut[],kerfMm=3,marginMm=10):OffcutPlan|null{
  if(!Number.isFinite(group.thicknessMm)||group.thicknessMm<=0||!Number.isFinite(kerfMm)||kerfMm<0||kerfMm>20||!Number.isFinite(marginMm)||marginMm<0||marginMm>50||
    ![group.stockWidthMm,group.stockHeightMm].every(n=>Number.isFinite(n)&&n>0&&n<=10000)||!group.parts.length||group.parts.length>300||offcuts.length>300||new Set(offcuts.map(p=>p.id)).size!==offcuts.length||
    group.parts.some(p=>!Number.isInteger(p.quantity)||p.quantity<=0||p.quantity>500||![p.widthMm,p.heightMm].every(n=>Number.isFinite(n)&&n>0))||group.parts.reduce((n,p)=>n+p.quantity,0)>1500)return null;
  if(new Set(group.parts.map(p=>p.id)).size!==group.parts.length)return null;
  const matching=offcuts.filter(p=>p.materialId===group.materialId&&p.thicknessMm===group.thicknessMm&&[p.widthMm,p.heightMm].every(n=>Number.isFinite(n)&&n>2*marginMm&&n<=10000));
  const stock=matching.map(p=>({id:p.id,widthMm:p.widthMm-2*marginMm,heightMm:p.heightMm-2*marginMm}));
  const options={sheetWidthMm:group.stockWidthMm,sheetHeightMm:group.stockHeightMm,kerfMm,marginMm};
  try{
    const baseline=packCutParts(group.parts,options);
    if(auditLayout(group.parts,baseline,kerfMm,marginMm).length)return null;
    const fit=fitPartsOnOffcuts(group.parts,stock,{kerfMm});
    const remaining=new Set(fit.unplacedPartIds);
    const parts=group.parts.flatMap(p=>Array.from({length:p.quantity},(_,i)=>({...p,id:p.id+"-"+(i+1),quantity:1}))).filter(p=>remaining.has(p.id));
    const sheets=packCutParts(parts,options).map(sheet=>({...sheet,parts:sheet.parts.map(part=>({...part,partId:part.partId.slice(0,-2)}))}));
    // Keep true stock coordinates; original stock IDs are never duplicated in a group.
    const translated={...fit,placements:fit.placements.map(p=>({...p,part:{...p.part,x:p.part.x+marginMm,y:p.part.y+marginMm}}))};
    if(sheets.length>baseline.length)return {fit:{placements:[],unplacedPartIds:group.parts.flatMap(p=>Array.from({length:p.quantity},(_,i)=>p.id+"-"+(i+1))),allPlaced:false},sheets:baseline,baselineSheets:baseline.length,usedOffcuts:0};
    // Audit original stock coordinates, across every new sheet and every used offcut.
    // Offcut groups are audit-only sheets; their utilization fields are not displayed.
    const offcutSheets:PackedSheet[]=matching.map((piece,index)=>({
      index:sheets.length+index,widthMm:piece.widthMm,heightMm:piece.heightMm,
      parts:translated.placements.filter(p=>p.stockId===piece.id).map(p=>p.part),
      utilization:0,materialUtilization:0,packingEnvelopeUtilization:0
    }));
    if(auditLayout(group.parts,[...sheets,...offcutSheets],kerfMm,marginMm).length)return null;
    return {fit:translated,sheets,baselineSheets:baseline.length,usedOffcuts:new Set(fit.placements.map(p=>p.stockId)).size};
  }catch{return null;}
}
