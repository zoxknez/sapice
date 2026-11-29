import {expect,test} from "@playwright/test";

test("transport planner shows bounded single-layer count with optional payload",async({page})=>{
 await page.goto("/sr/za-udruzenja");
 const section=page.locator("#cargo-planner");
 await section.locator("summary").click();
 for(const [label,value] of [["Unutrašnja širina tereta (mm)","2000"],["Unutrašnja dužina tereta (mm)","3000"],["Unutrašnja visina tereta (mm)","1500"],["Širina otvora (mm)","1800"],["Visina otvora (mm)","1400"],["Stvarna ukupna širina skloništa (mm)","900"],["Stvarna ukupna dubina skloništa (mm)","900"],["Stvarna ukupna visina skloništa (mm)","800"],["Izmerena masa jednog skloništa (kg), opciono","20"],["Preostala dozvoljena nosivost tereta (kg), opciono","100"]]){
  await section.getByLabel(label,{exact:true}).fill(value);
 }
 await expect(section).toContainText("Geometrijski kapacitet: 6");
 await expect(section).toContainText("Po turi: 5");
 await expect(section).toContainText("Ture: 2");
});

test("standalone local archive can retrieve and delete an IndexedDB package",async({page})=>{
 await page.goto("/offline-vault.html");
 await expect(page.getByText("Nema sačuvanih paketa. / No saved packages.")).toBeVisible();
 await page.evaluate(()=>new Promise<void>((resolve,reject)=>{
  const request=indexedDB.open("sapice-archives",1);
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result;
   const tx=db.transaction(["metadata","archives"],"readwrite");
   const blob=new Blob([new Uint8Array(22)],{type:"application/zip"});
   tx.objectStore("metadata").put({id:"test-archive",filename:"test-archive.zip",bytes:blob.size,createdAt:"2026-01-01T00:00:00.000Z",locale:"sr"});
   tx.objectStore("archives").put(blob,"test-archive");
   tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>{db.close();reject(tx.error);};
  };
 }));
 await page.getByRole("button",{name:"Osveži / Refresh"}).click();
 await expect(page.getByText("test-archive.zip",{exact:true})).toBeVisible();
 const [download]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Preuzmi / Download"}).click()]);
 expect(download.suggestedFilename()).toBe("test-archive.zip");
 page.once("dialog",dialog=>dialog.accept());
 await page.getByRole("button",{name:"Obriši / Delete"}).click();
 await expect(page.getByText("Nema sačuvanih paketa. / No saved packages.")).toBeVisible();
});
