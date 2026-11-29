import {describe,expect,it} from "vitest";
import {writeLocalSnapshot,isCurrentSnapshot} from "@/lib/local-snapshot";

describe("local snapshot persistence",()=>{
 it("preserves new records against stale and unreadable editors",()=>{
  const values=new Map<string,string>();
  const store={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};
  expect(writeLocalSnapshot(store,"record",undefined,"unreadable")).toBe("FAILED");
  expect(isCurrentSnapshot(store,"record",undefined)).toBe(false);
  expect(writeLocalSnapshot(store,"record",null,"first")).toBe("OK");
  expect(writeLocalSnapshot(store,"record",null,"stale")).toBe("STALE");
  expect(values.get("record")).toBe("first");
  expect(isCurrentSnapshot(store,"record","first")).toBe(true);
  expect(writeLocalSnapshot(store,"record","first","second")).toBe("OK");
  expect(values.get("record")).toBe("second");
 });
 it("reports read and quota failures without claiming success",()=>{
  const badRead={getItem:()=>{throw Error("denied");},setItem:()=>{throw Error("denied");}};
  const badWrite={getItem:()=>null,setItem:()=>{throw Error("quota");}};
  expect(writeLocalSnapshot(badRead,"record",null,"new")).toBe("FAILED");
  expect(writeLocalSnapshot(badWrite,"record",null,"new")).toBe("FAILED");
  expect(isCurrentSnapshot(badRead,"record",null)).toBe(false);
 });
});
