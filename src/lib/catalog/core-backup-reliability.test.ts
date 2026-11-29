import {describe,expect,it} from "vitest";
import {collectCoreBackup,parseCoreBackup,restoreCoreBackup,snapshotCoreBackup} from "@/lib/catalog/core-backup";
import {emptyWorkshop,workshopStorageKey} from "@/lib/catalog/inventory";
import {emptyPriceProfile,priceProfileStorageKey} from "@/lib/catalog/budget";
import {projectStorageKey} from "@/lib/catalog/local-projects";
function mockStorage(){
 const data=new Map<string,string>();
 return {data,getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);},removeItem:(key:string)=>{data.delete(key);}};
}
const backup={version:1 as const,workshop:emptyWorkshop,prices:emptyPriceProfile};
describe("core backup reliability",()=>{
 it("rejects input that the downstream parsers would silently discard",()=>{
  expect(parseCoreBackup({version:1,workshop:{...emptyWorkshop,items:[{materialId:"x".repeat(101),quantity:1,unit:"PIECE",offcuts:[]}]}})).toBeNull();
  expect(parseCoreBackup({version:1,prices:{...emptyPriceProfile,prices:{constructor:1}}})).toBeNull();
  expect(parseCoreBackup(JSON.parse(\'{"version":1,"prices":{"version":1,"currency":"RSD","prices":{"__proto__":1}}}\'))).toBeNull();
  expect(parseCoreBackup(backup)).toEqual(backup);
 });
 it("validates the stored projects version before collecting backup data",()=>{
  const store=mockStorage();
  store.setItem(projectStorageKey,JSON.stringify({version:2,projects:[]}));
  expect(collectCoreBackup(store as unknown as Storage)).toBeNull();
 });
 it("rejects changed included categories but ignores unrelated changes",()=>{
  const store=mockStorage(),expected=snapshotCoreBackup(store,backup);
  store.setItem(priceProfileStorageKey,"newer");
  expect(restoreCoreBackup(store,backup,expected)).toBe("STALE");
  expect(store.getItem(workshopStorageKey)).toBeNull();
  expect(store.getItem(priceProfileStorageKey)).toBe("newer");
  const current=snapshotCoreBackup(store,backup);
  store.setItem("unrelated","changed");
  expect(restoreCoreBackup(store,backup,current)).toBe("OK");
  expect(store.getItem("unrelated")).toBe("changed");
 });
 it("rolls back only successful writes when a later write fails",()=>{
  const store=mockStorage();
  store.setItem(workshopStorageKey,"old");
  const original=store.setItem;
  store.setItem=(key,value)=>{if(key===priceProfileStorageKey)throw Error("quota");original(key,value);};
  expect(restoreCoreBackup(store,backup)).toBe("FAILED");
  expect(store.getItem(workshopStorageKey)).toBe("old");
  expect(store.getItem(priceProfileStorageKey)).toBeNull();
 });
 it("does not overwrite a concurrent change when rolling back",()=>{
  const store=mockStorage(),original=store.setItem;
  store.setItem=(key,value)=>{if(key===priceProfileStorageKey){original(workshopStorageKey,"external");throw Error("quota");}original(key,value);};
  expect(restoreCoreBackup(store,backup)).toBe("ROLLBACK_FAILED");
  expect(store.getItem(workshopStorageKey)).toBe("external");
 });
});
