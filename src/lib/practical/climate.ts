/** NASA POWER daily point API. Grid observations/reanalysis are not design loads or on-site measurements. */
export const powerParameters = ["T2M_MIN","T2M_MAX","RH2M","PRECTOTCORR","WS10M","ALLSKY_SFC_SW_DWN"] as const;
export type PowerParameter = typeof powerParameters[number];
const bounds: Record<PowerParameter,[number,number]> = {T2M_MIN:[-100,70],T2M_MAX:[-100,70],RH2M:[0,100],PRECTOTCORR:[0,3000],WS10M:[0,150],ALLSKY_SFC_SW_DWN:[0,30]};
export function powerUrl(lat:number,lon:number,year:number):string|null {
  if (![lat,lon,year].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180||!Number.isInteger(year)||year<1984||year>=new Date().getUTCFullYear()) return null;
  const params=new URLSearchParams({parameters:powerParameters.join(","),community:"RE",latitude:String(lat),longitude:String(lon),start:String(year)+"0101",end:String(year)+"1231",format:"JSON","time-standard":"UTC"});
  return "https://power.larc.nasa.gov/api/temporal/daily/point?"+params.toString();
}
function record(value:unknown):Record<string,unknown>|null {return value!==null && typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:null;}
export function summarizePower(raw:unknown) {
  const root=record(raw), parameters=record(record(root?.properties)?.parameter);
  if(!parameters)return null;
  const result=powerParameters.map(key=>{
    const series=record(parameters[key]);
    const [lo,hi]=bounds[key];
    const valid=Object.entries(series??{}).filter(([day,value])=>/^\d{8}$/.test(day)&&typeof value==="number"&&Number.isFinite(value)&&value>=lo&&value<=hi).sort(([a],[b])=>a.localeCompare(b));
    const values=valid.map(([,v])=>v as number);
    const expected=Object.keys(series??{}).length;
    return {key,valid:values.length,expected,min:values.length?Math.min(...values):null,max:values.length?Math.max(...values):null,mean:values.length?values.reduce((a,b)=>a+b,0)/values.length:null,sum:values.length?values.reduce((a,b)=>a+b,0):null};
  });
  return result.some(item=>item.valid>0)?result:null;
}
