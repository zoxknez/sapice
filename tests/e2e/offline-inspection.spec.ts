import {expect,test} from "@playwright/test";
test("standalone inspection reads local registry, filters due records and does not overwrite",async({page})=>{
 await page.goto("/offline-inspection.html");
 const id="12345678-1234-4234-8234-123456789abc";
 const registry={version:1,shelters:[{id,slug:"example",fingerprint:"0123456789abcdef",name:"Field test shelter",site:"Private label",createdOn:"2025-01-01",nextCheck:"2025-01-02",state:"INSTALLED",logs:[]}]};
 await page.evaluate(r=>localStorage.setItem("sapice:shelter-registry:v1",JSON.stringify(r)),registry);
 await page.getByRole("button",{name:"Osveži / Refresh"}).click();
 await expect(page.getByRole("heading",{name:"Field test shelter"})).toBeVisible();
 await page.locator("#filter").selectOption("due");
 await expect(page.getByText("Dospelo / Due",{exact:false}).first()).toBeVisible();
 await page.locator("#query").fill("SAPICE:"+id);
 await expect(page.getByRole("heading",{name:"Field test shelter"})).toBeVisible();
 await page.locator("#query").fill("not-found");
 await expect(page.getByRole("heading",{name:"Field test shelter"})).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("sapice:shelter-registry:v1")!))).toEqual(registry);
});


test("field maintenance saves note and due date and rejects a changed snapshot",async({page})=>{
 await page.goto("/offline-inspection.html");
 const id="12345678-1234-4234-8234-123456789abc";
 const key="sapice:shelter-registry:v1";
 const registry={version:1,shelters:[{id,slug:"example",fingerprint:"0123456789abcdef",name:"Field test shelter",site:"Private label",createdOn:"2025-01-01",nextCheck:"2025-01-02",state:"INSTALLED",logs:[]}]};
 await page.evaluate(({key,registry})=>localStorage.setItem(key,JSON.stringify(registry)),{key,registry});
 await page.getByRole("button",{name:"Osveži / Refresh"}).click();
 await page.getByText("Dodaj servisni zapis / Add maintenance record",{exact:true}).click();
 await page.getByLabel("Vrsta / Type").selectOption("REPAIR");
 await page.getByLabel("Napomena / Note").fill("Repaired floor");
 await page.getByLabel("Sledeći pregled / Next inspection",{exact:true}).fill("2027-01-02");
 await page.getByRole("button",{name:"Sačuvaj lokalno / Save locally"}).click();
 await expect(page.locator("#message")).toContainText("Record saved locally.");
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),key);
 expect(saved.shelters[0].nextCheck).toBe("2027-01-02");
 expect(saved.shelters[0].logs).toHaveLength(1);
 expect(saved.shelters[0].logs[0].note).toBe("Repaired floor");
 await page.getByText("Dodaj servisni zapis / Add maintenance record",{exact:true}).click();
 await page.getByLabel("Napomena / Note").fill("Stale edit");
 await page.evaluate(key=>{const data=JSON.parse(localStorage.getItem(key)!);data.shelters[0].site="Updated elsewhere";localStorage.setItem(key,JSON.stringify(data));},key);
 await page.getByRole("button",{name:"Sačuvaj lokalno / Save locally"}).click();
 await expect(page.locator("#message")).toContainText("Registry changed elsewhere.");
 const after=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),key);
 expect(after.shelters[0].site).toBe("Updated elsewhere");
 expect(after.shelters[0].logs).toHaveLength(1);
 await expect(page.getByLabel("Napomena / Note")).toHaveValue("Stale edit");
 await page.getByRole("button",{name:"Izvezi kopiju / Export backup"}).click();
 await expect(page.locator("#message")).toContainText("Refresh the registry before exporting.");
});
