import {shelterIdPattern} from "@/lib/catalog/shelter-qr";
type Detection={rawValue:string};
type Detector={detect(source:ImageBitmap):Promise<Detection[]>};
type DetectorConstructor={new(options:{formats:string[]}):Detector;getSupportedFormats():Promise<string[]>};
export function extractShelterQr(values:readonly string[]):string|null{
 const ids=new Set(values.filter(v=>v.startsWith("SAPICE:")&&shelterIdPattern.test(v.slice(7))));
 return ids.size===1?[...ids][0]:null;
}
/** Native image decoding only, no live camera permission, no remote service. */
export async function readShelterQr(file:File):Promise<{status:"OK";payload:string}|{status:"UNSUPPORTED"|"INVALID"|"NOT_FOUND"|"FAILED"}>{
 const Native=(globalThis as typeof globalThis & {BarcodeDetector?:DetectorConstructor}).BarcodeDetector;
 if(!Native||typeof createImageBitmap!=="function")return {status:"UNSUPPORTED"};
 if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size<1||file.size>8_000_000)return {status:"INVALID"};
 let bitmap:ImageBitmap|undefined;
 try{
  if(!(await Native.getSupportedFormats()).includes("qr_code"))return {status:"UNSUPPORTED"};
  bitmap=await createImageBitmap(file);
  if(bitmap.width*bitmap.height>25_000_000)return {status:"INVALID"};
  const results=await new Native({formats:["qr_code"]}).detect(bitmap);
  const payload=extractShelterQr(results.map(r=>r.rawValue));
  return payload?{status:"OK",payload}:{status:"NOT_FOUND"};
 }catch{return {status:"FAILED"};}
 finally{bitmap?.close();}
}
