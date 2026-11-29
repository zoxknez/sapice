/** Local exact basket optimizer: one whole requirement from one supplier, fixed delivery per used supplier.
 * All prices are user quotes in one currency; no external calls or price assumptions.
 * Does not split a requirement across suppliers, assume stock, or model minimum order values.
 */
export type Requirement = {id:string; quantity:number};
export type Supplier = {id:string; delivery:number};
export type Quote = {requirementId:string; supplierId:string; packQuantity:number; packPrice:number};
export type Purchase = {requirementId:string; supplierId:string; packs:number; suppliedQuantity:number; cost:number};
export type Basket = {status:"COMPLETE"; purchases:Purchase[]; supplierIds:string[]; goods:number; delivery:number; total:number} | {status:"UNKNOWN"; missing:string[]} | {status:"INVALID"};
const cents=(value:number)=>Math.round(value*100);
const money=(value:number)=>Number.isFinite(value)&&value>=0&&value<=1e9&&Math.abs(value*100-cents(value))<1e-4;
const quantity=(value:number)=>Number.isFinite(value)&&value>=0.001&&value<=1e6&&Math.abs(value*1000-Math.round(value*1000))<1e-4;

export function optimizeBasket(requirements:readonly Requirement[], suppliers:readonly Supplier[], quotes:readonly Quote[]):Basket {
  if(requirements.length>100||suppliers.length>6||quotes.length>600||new Set(requirements.map(r=>r.id)).size!==requirements.length||new Set(suppliers.map(s=>s.id)).size!==suppliers.length||
    requirements.some(r=>!r.id||!quantity(r.quantity))||suppliers.some(s=>!s.id||!money(s.delivery))) return {status:"INVALID"};
  const index=new Map(suppliers.map((s,i)=>[s.id,i]));
  const ids=new Set(requirements.map(r=>r.id));
  const seen=new Set<string>();
  const byRequirement=new Map<string,Quote[]>();
  for(const q of quotes){
    const key=JSON.stringify([q.requirementId,q.supplierId]);
    if(!ids.has(q.requirementId)||!index.has(q.supplierId)||seen.has(key)||!quantity(q.packQuantity)||!money(q.packPrice))return {status:"INVALID"};
    seen.add(key);
    const group=byRequirement.get(q.requirementId)??[];group.push(q);byRequirement.set(q.requirementId,group);
  }
  const missing=requirements.filter(r=>!byRequirement.get(r.id)?.length).map(r=>r.id);
  if(missing.length)return {status:"UNKNOWN",missing};
  type State={goods:number; purchases:Purchase[]};
  let states=new Map<number,State>([[0,{goods:0,purchases:[]}]]);
  for(const r of requirements){
    const next=new Map<number,State>();
    for(const [mask,state] of states){
      for(const q of byRequirement.get(r.id)??[]){
        const packs=Math.ceil(Math.round(r.quantity*1000)/Math.round(q.packQuantity*1000));
        const cost=packs*cents(q.packPrice);
        const goods=state.goods+cost;
        // Costs are nonnegative: an unrepresentable branch cannot later become valid.
        if(!Number.isSafeInteger(goods))continue;
        const newMask=mask|(1<<index.get(q.supplierId)!);
        const old=next.get(newMask);
        if(!old||goods<old.goods)next.set(newMask,{goods,purchases:[...state.purchases,{requirementId:r.id,supplierId:q.supplierId,packs,suppliedQuantity:packs*Math.round(q.packQuantity*1000)/1000,cost:cost/100}]});
      }
    }
    if(!next.size)return {status:"INVALID"};
    states=next;
  }
  let best:Extract<Basket,{status:"COMPLETE"}>|null=null;
  let bestCents=Infinity;
  for(const [mask,state] of states){
    const used=suppliers.filter((_,i)=>(mask&(1<<i))!==0);
    const delivery=used.reduce((sum,s)=>sum+cents(s.delivery),0);
    const total=state.goods+delivery;
    if(!Number.isSafeInteger(total))continue;
    if(!best||total<bestCents){bestCents=total;best={status:"COMPLETE",purchases:state.purchases,supplierIds:used.map(s=>s.id),goods:state.goods/100,delivery:delivery/100,total:total/100};}
  }
  return best??{status:"INVALID"};
}
