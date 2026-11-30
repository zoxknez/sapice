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
export const MAX_POWER_BYTES=2_000_000;
function dayYear(day:string):number|null{
 if(!/^\d{8}$/.test(day))return null;
 const year=Number(day.slice(0,4)),month=Number(day.slice(4,6)),date=Number(day.slice(6));
 if(year<1984||year>=new Date().getUTCFullYear()||month<1||month>12||date<1||date>31)return null;
 const actual=new Date(Date.UTC(year,month-1,date));
 return actual.getUTCMonth()===month-1&&actual.getUTCDate()===date?year:null;
}
/** Annual summaries: report missing days against the calendar, not just returned rows. */
export function summarizePower(raw:unknown,requestedYear?:number) {
 const root=record(raw),parameters=record(record(root?.properties)?.parameter);
 if(!parameters)return null;
 if(requestedYear!==undefined&&(!Number.isInteger(requestedYear)||requestedYear<1984||requestedYear>=new Date().getUTCFullYear()))return null;
 let year=requestedYear;
 const seriesByKey=new Map<PowerParameter,Record<string,unknown>>();
 for(const key of powerParameters){
  if(!Object.hasOwn(parameters,key))continue;
  const series=record(parameters[key]);
  if(!series)return null;
  const days=Object.keys(series);
  if(days.length>366)return null;
  for(const day of days){
   const y=dayYear(day);
   if(y===null||(year!==undefined&&year!==y))return null;
   year=y;
  }
  seriesByKey.set(key,series);
 }
 if(year===undefined)return null;
 const expected=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;
 const result=powerParameters.map(key=>{
  const [lo,hi]=bounds[key];
  const values=Object.values(seriesByKey.get(key)??{}).filter((v):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=lo&&v<=hi);
  const sum=values.reduce((a,b)=>a+b,0);
  return {key,valid:values.length,expected,min:values.length?Math.min(...values):null,max:values.length?Math.max(...values):null,mean:values.length?sum/values.length:null,sum:values.length?sum:null};
 });
 return result.some(item=>item.valid>0)?result:null;
}
/** Enforce the same byte limit on streamed network responses as imported files. */
export async function readPowerResponse(response:Response):Promise<unknown>{
 if(!response.ok||!response.body)throw Error("Response unavailable");
 const length=response.headers.get("content-length");
 if(length!==null&&Number(length)>MAX_POWER_BYTES)throw Error("Too large");
 const reader=response.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});
 let size=0,text="";
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.byteLength;
   if(size>MAX_POWER_BYTES)throw Error("Too large");
   text+=decoder.decode(value,{stream:true});
  }
  text+=decoder.decode();
  return JSON.parse(text) as unknown;
 }catch(error){try{await reader.cancel();}catch{/* stream already closed */}throw error;}
 finally{reader.releaseLock();}
}
