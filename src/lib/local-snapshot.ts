/** Best-effort protection from stale browser records. localStorage does not offer atomic CAS. */
type LocalStore=Pick<Storage,"getItem"|"setItem">;
export function writeLocalSnapshot(storage:LocalStore,key:string,expected:string|null|undefined,next:string):"OK"|"STALE"|"FAILED"{
 if(expected===undefined)return "FAILED";
 try{
  if(storage.getItem(key)!==expected)return "STALE";
  storage.setItem(key,next);
  return "OK";
 }catch{return "FAILED";}
}
export function isCurrentSnapshot(storage:LocalStore,key:string,expected:string|null|undefined){
 if(expected===undefined)return false;
 try{return storage.getItem(key)===expected;}catch{return false;}
}
