/** Whitespace-separated decimal samples. No coercion of hexadecimal, empty or non-finite values. */
export const MAX_HOURLY_SERIES_CHARS=8192;
export function parseHourlySeries(raw:string,count:number):number[]|null{
 if(!Number.isInteger(count)||count<1||count>168||raw.length>MAX_HOURLY_SERIES_CHARS)return null;
 const trimmed=raw.trim();
 if(!trimmed)return null;
 const tokens=trimmed.split(/\s+/);
 if(tokens.length!==count)return null;
 const decimal=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
 if(tokens.some(token=>!decimal.test(token)))return null;
 const result=tokens.map(Number);
 return result.every(Number.isFinite)?result:null;
}
