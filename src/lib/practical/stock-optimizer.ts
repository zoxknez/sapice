import {auditLayout} from "@/lib/layout-audit";
import {packCutParts,type NestablePart,type PackedSheet} from "@/lib/nesting";
type Options=NonNullable<Parameters<typeof packCutParts>[1]>;
const orders=["LONGEST","AREA","PERIMETER","WIDTH","HEIGHT"] as const;
export function optimizeSheets(parts:NestablePart[],options:Options){
  if(parts.reduce((n,p)=>n+p.quantity,0)>1500||parts.some(p=>!Number.isInteger(p.quantity)||p.quantity<=0||![p.widthMm,p.heightMm].every(n=>Number.isFinite(n)&&n>0)||(p.trapezoidRearHeightMm??0)>p.heightMm))return null;
  if(![options.sheetWidthMm??2500,options.sheetHeightMm??1250].every(n=>Number.isFinite(n)&&n>0&&n<=10000)||![options.marginMm??10,options.kerfMm??3].every(n=>Number.isFinite(n)&&n>=0&&n<=50))return null;
  let best:{order:typeof orders[number];sheets:PackedSheet[]}|null=null;
  for(const order of orders){
    try{const sheets=packCutParts(parts,{...options,order});if(auditLayout(parts,sheets,options.kerfMm??3,options.marginMm??10).length===0&&(!best||sheets.length<best.sheets.length))best={order,sheets};}catch{/* infeasible layout */}
  }
  return best;
}
export type LinearInput={id:string;lengthMm:number;quantity:number};
export function optimizeLinear(parts:readonly LinearInput[],stockLengthMm:number,kerfMm:number,trimMm:number){
  if(!Number.isFinite(stockLengthMm)||stockLengthMm<=0||stockLengthMm>20000||![kerfMm,trimMm].every(n=>Number.isFinite(n)&&n>=0&&n<=50)||parts.reduce((n,p)=>n+p.quantity,0)>1500||new Set(parts.map(p=>p.id)).size!==parts.length||parts.some(p=>!Number.isInteger(p.quantity)||p.quantity<=0||!Number.isFinite(p.lengthMm)||p.lengthMm<=0||p.lengthMm+kerfMm>stockLengthMm-2*trimMm))return null;
  const items=parts.flatMap(p=>Array.from({length:p.quantity},(_,i)=>({id:p.id+"-"+(i+1),lengthMm:p.lengthMm}))).sort((a,b)=>b.lengthMm-a.lengthMm||a.id.localeCompare(b.id));
  const bars:Array<{remainingMm:number;cuts:Array<{id:string;lengthMm:number;startMm:number}>}>=[];
  for(const part of items){
    const needed=part.lengthMm+kerfMm;
    let bar=bars.filter(b=>b.remainingMm>=needed).sort((a,b)=>a.remainingMm-b.remainingMm)[0];
    if(!bar){bar={remainingMm:stockLengthMm-2*trimMm,cuts:[]};bars.push(bar);}
    bar.cuts.push({...part,startMm:stockLengthMm-trimMm-bar.remainingMm});
    bar.remainingMm-=needed;
  }
  return bars;
}
