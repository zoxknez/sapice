import {expect, test} from "@playwright/test";

test("finder explains an empty result with one-step relaxations", async ({page}) => {
  await page.goto("/sr/pronadji-model?heating=passive&climate=severe");

  await expect(page.getByRole("heading", {name: "Trenutno nema modela koji prolazi sve uslove."})).toBeVisible();
  await page.getByRole("button", {name: /Dozvoli i grejane i pasivne modele/}).click();

  await expect(page.getByText("Nordijska Solo grejana", {exact: true})).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.has("heating")).toBe(false);
});

test("finder suggests the smallest sufficient footprint in English", async ({page}) => {
  await page.goto("/en/find-model?animal=dog&dogSize=large&width=900&depth=900");

  await page.getByRole("button", {name: /Allow 1150 × 1350 mm of space/}).click();
  await expect(page.getByText("Alpine Large Winter", {exact: true})).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get("width")).toBe("1150");
  await expect.poll(() => new URL(page.url()).searchParams.get("depth")).toBe("1350");
});

test("catalog comparison tray tracks the selection", async ({page}) => {
  await page.goto("/sr/modeli");

  await page.getByRole("button", {name: "Uporedi"}).nth(0).click();
  const tray = page.getByRole("region", {name: "Izbor za poređenje"});
  await expect(tray).toBeVisible();
  await expect(tray.getByText("Izaberite još jedan model (do 3).")).toBeVisible();

  await page.getByRole("button", {name: "Uporedi"}).nth(0).click();
  await expect(tray.getByRole("button", {name: "Prikaži tabelu"})).toBeVisible();

  await tray.getByRole("button", {name: "Ukloni Nordijska Solo zimska iz izbora"}).click();
  await expect.poll(() => new URL(page.url()).searchParams.get("compare")).toBe("nordic-duo-winter");
});

test("model page links the heating counterpart and related models", async ({page}) => {
  await page.goto("/sr/modeli/nordic-quad-winter");

  await expect(page.getByRole("heading", {name: "Slični modeli"})).toBeAttached();
  await page.locator(".variant-callout").click();
  await expect(page).toHaveURL(/\/sr\/modeli\/nordic-quad-heated$/);
  await expect(page.getByRole("heading", {level: 1, name: "Nordijska Četvorka grejana"})).toBeVisible();
});

test("header marks the current section", async ({page}) => {
  await page.goto("/en/models/alpine-medium-winter");
  // Desktop and mobile navigation both carry the state; only one of them is visible per viewport.
  const current = page.locator('header a[aria-current="page"]');
  await expect(current).toHaveCount(2);
  await expect(current.first()).toHaveText("Models");
});

test("Serbian model page does not leak English status vocabulary", async ({page}) => {
  for (const path of ["/sr", "/sr/metodologija", "/sr/vodici", "/sr/modeli/rescue-modular-eight-heated"]) {
    await page.goto(path);
    const text = await page.locator("main").innerText();
    for (const term of ["PROVISIONAL", "PROVISION ", "ASSUMPTION", "DATA_VALIDATED", "FIELD_TESTED", "community", "DIY", "footprint"]) {
      expect(text, `${path} contains ${term}`).not.toContain(term);
    }
  }
});


test("comparison actions remain reachable from selected mobile cards",async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto("/sr/modeli");
  const toggles=page.locator(".compare-toggle");
  await toggles.nth(0).click();
  await toggles.nth(1).click();
  const tray=page.locator(".compare-tray"),grid=page.locator(".model-grid");
  expect((await tray.boundingBox())!.y).toBeLessThan((await grid.boundingBox())!.y);
  await page.locator(".compare-card-go").last().click();
  await expect(page.locator("#compare")).toBeFocused();
  const scroll=page.getByRole("region",{name:"Tabela poređenja, horizontalno skrolovanje"});
  await scroll.focus();
  await expect(scroll).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  await expect(page.getByRole("group",{name:"Grejanje"})).toBeVisible();
});


test("catalog thumbnail gradient IDs are unique and survive filtering",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/sr/modeli");
 const unique=()=>page.locator(".model-thumbnail defs [id]").evaluateAll(nodes=>nodes.length===new Set(nodes.map(node=>node.id)).size);
 expect(await unique()).toBe(true);
 const query=page.getByRole("searchbox",{name:"Pretražite modele"});
 await query.fill("nordic");
 await expect.poll(()=>page.locator(".catalog-model").count()).toBeGreaterThan(0);
 expect(await unique()).toBe(true);
 await query.clear();
 await expect.poll(()=>page.locator(".catalog-model").count()).toBe(74);
 expect(await unique()).toBe(true);
});
