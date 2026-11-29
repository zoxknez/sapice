import {describe, expect, it} from "vitest";
import {optimizeBasket} from "@/lib/catalog/procurement";
import {dateStatus,maintenanceTotal,parseProjects,validDate, type SavedProject} from "@/lib/catalog/local-projects";
import {partDxf} from "@/lib/practical/part-export";

describe("local procurement",()=>{
  const requirements=[{id:"a",quantity:3},{id:"b",quantity:2}];
  const suppliers=[{id:"A",delivery:20},{id:"B",delivery:10}];
  const quotes=[{requirementId:"a",supplierId:"A",packQuantity:2,packPrice:10},{requirementId:"b",supplierId:"A",packQuantity:2,packPrice:10},{requirementId:"a",supplierId:"B",packQuantity:1,packPrice:8},{requirementId:"b",supplierId:"B",packQuantity:2,packPrice:12}];
  it("accounts for packages and delivery once per supplier, not independent cheapest lines",()=>{
    const result=optimizeBasket(requirements,suppliers,quotes);
    expect(result).toMatchObject({status:"COMPLETE",supplierIds:["B"],goods:36,delivery:10,total:46});
    const onlyA=optimizeBasket(requirements,suppliers,quotes.filter(q=>q.supplierId==="A"));
    expect(onlyA).toMatchObject({status:"COMPLETE",goods:30,delivery:20,total:50});
    if(onlyA.status==="COMPLETE")expect(onlyA.purchases[0]).toMatchObject({packs:2,suppliedQuantity:4});
  });
  it("keeps missing and zero prices distinct",()=>{
    expect(optimizeBasket(requirements,suppliers,[])).toEqual({status:"UNKNOWN",missing:["a","b"]});
    expect(optimizeBasket([{id:"a",quantity:0.3}],[{id:"A",delivery:0}],[{requirementId:"a",supplierId:"A",packQuantity:0.1,packPrice:0}])).toMatchObject({status:"COMPLETE",total:0,purchases:[{packs:3}]});
    expect(optimizeBasket([],[],[])).toMatchObject({status:"COMPLETE",total:0});
  });
  it("rejects malformed prices, duplicate quotes and unusable quantities",()=>{
    expect(optimizeBasket(requirements,suppliers,[...quotes,quotes[0]])).toEqual({status:"INVALID"});
    expect(optimizeBasket(requirements,suppliers,[{...quotes[0],packPrice:NaN}])).toEqual({status:"INVALID"});
    expect(optimizeBasket(requirements,suppliers,[{...quotes[0],packQuantity:0}])).toEqual({status:"INVALID"});
  });
  it("matches exhaustive assignments on a deterministic grid of delivery costs",()=>{
    for(let a=0;a<=30;a+=5)for(let b=0;b<=30;b+=5){
      const result=optimizeBasket(requirements,[{id:"A",delivery:a},{id:"B",delivery:b}],quotes);
      expect(result).toMatchObject({status:"COMPLETE",total:Math.min(30+a,36+b,32+a+b,34+a+b)});
    }
  });
});

describe("local project backups",()=>{
  const project:SavedProject={id:"p1",slug:"osb-economy-cat",fingerprint:"abc123",name:"Shelter",createdOn:"2026-11-29",units:1,currency:"RSD",nextCheck:"2026-12-01",logs:[{id:"l1",date:"2026-11-29",kind:"REPAIR",note:"Check",cost:"10.20"},{id:"l2",date:"2026-11-29",kind:"CLEANING",note:"",cost:""}]};
  it("round trips valid notes without promoting validation",()=>{
    expect(parseProjects({version:1,projects:[project]})).toEqual([project]);
    expect(maintenanceTotal(project)).toEqual({known:10.2,unknown:1});
    expect(parseProjects({version:1,projects:[{...project,validationState:"FIELD_TESTED"}]})?.[0]).not.toHaveProperty("validationState");
  });
  it("rejects bad dates, duplicate records and bad costs",()=>{
    expect(validDate("2026-02-29")).toBe(false);
    expect(validDate("2024-02-29")).toBe(true);
    expect(parseProjects({version:1,projects:[project,project]})).toBeNull();
    expect(parseProjects({version:1,projects:[{...project,logs:[{...project.logs[0],cost:"-2"}]}]})).toBeNull();
    expect(dateStatus("2026-11-28","2026-11-29")).toBe("OVERDUE");
    expect(dateStatus("2026-11-29","2026-11-29")).toBe("TODAY");
  });
});

describe("DXF technical export",()=>{
  const panel={id:"panel",shape:"rectangle" as const,widthMm:600,heightMm:500,thicknessMm:12,quantity:1};
  const hole={type:"roundedRectangle" as const,xMm:100,yMm:100,widthMm:150,heightMm:180,radiusMm:75};
  it("uses millimetres and closed polylines, with exact arcs for round corners",()=>{
    const dxf=partDxf({...panel,cutouts:[hole]})!;
    expect(dxf).toContain("$INSUNITS\r\n70\r\n4");
    expect(dxf.match(/LWPOLYLINE/g)).toHaveLength(2);
    expect(dxf.match(/42\r\n-0\.414/g)).toHaveLength(4);
    expect(dxf.endsWith("EOF\r\n")).toBe(true);
  });
  it("blocks holes touching the edge or outside the panel",()=>{
    expect(partDxf({...panel,cutouts:[{...hole,xMm:0}]})).toBeNull();
    expect(partDxf({...panel,cutouts:[{...hole,xMm:550}]})).toBeNull();
  });
});
