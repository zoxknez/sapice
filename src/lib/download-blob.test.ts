import {describe,expect,it,vi} from "vitest";
import {downloadBlob} from "@/lib/download-blob";
describe("browser download cleanup",()=>{
 for(const failure of ["none","create","append","click"]){
  it("schedules cleanup when "+failure,()=>{
   const revoke=vi.fn(),remove=vi.fn(),timers:Array<()=>void>=[];
   const anchor={href:"",download:"",remove,click:()=>{if(failure==="click")throw Error("click");}};
   vi.stubGlobal("URL",{createObjectURL:()=>"blob:test",revokeObjectURL:revoke});
   vi.stubGlobal("document",{createElement:()=>{if(failure==="create")throw Error("create");return anchor;},body:{appendChild:()=>{if(failure==="append")throw Error("append");}}});
   vi.stubGlobal("window",{setTimeout:(fn:()=>void,delay:number)=>{expect(delay).toBe(1000);timers.push(fn);}});
   try{
    const start=()=>downloadBlob("example.csv",new Blob(["data"]));
    if(failure==="none"){expect(start).not.toThrow();expect(anchor.download).toBe("example.csv");}
    else expect(start).toThrow();
    expect(remove).toHaveBeenCalledTimes(failure==="create"?0:1);
    expect(revoke).not.toHaveBeenCalled();
    expect(timers).toHaveLength(1);timers[0]();
    expect(revoke).toHaveBeenCalledWith("blob:test");
   }finally{vi.unstubAllGlobals();}
  });
 }
});
