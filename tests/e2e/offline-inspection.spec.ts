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
