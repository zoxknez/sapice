import {expect, test} from "@playwright/test";

const viewports = [
  {width: 1440, height: 900},
  {width: 1280, height: 800},
  {width: 768, height: 1024},
  {width: 390, height: 844},
  {width: 360, height: 800},
  {width: 320, height: 568},
  {width: 430, height: 932}
];

const pages = [
  ["homepage", "/sr"],
  ["catalog", "/sr/modeli"],
  ["finder", "/sr/pronadji-model"],
  ["passive model", "/sr/modeli/nordic-solo-winter"],
  ["heated model", "/sr/modeli/nordic-solo-heated"],
  ["large multichamber model", "/sr/modeli/rescue-modular-eight"],
  ["methodology", "/sr/metodologija"],
  ["model sources", "/sr/modeli/nordic-quad-winter#sources"],
  ["offline page", "/sr/offline"],
  ["emergency", "/sr/hitno"],
  ["build with what you have", "/sr/napravi-od-onoga-sto-imas"],
  ["budget", "/sr/budzet"],
  ["retrofit", "/sr/unapredi-kucicu"],
  ["rescue batch", "/sr/za-udruzenja"],
  ["reuse", "/sr/ponovna-upotreba"],
  ["materials", "/sr/materijali"],
  ["guides", "/sr/vodici"],
  ["topic page", "/sr/planovi/jeftina-kucica-za-macke"],
  ["practical model", "/sr/modeli/tote-eps-lined"],
  ["English emergency", "/en/emergency"],
  ["English budget", "/en/budget"],
  ["English catalog", "/en/models"],
  ["English rescue", "/en/rescue"]
] as const;
const notFoundPath = "/sr/modeli/nonexistent-model";

test("core routes fit the requested responsive widths", async ({page}, testInfo) => {
  test.setTimeout(420_000);
  test.skip(testInfo.project.name !== "chromium", "Uses exact CSS viewport sizes.");
  const runtimeErrors: string[] = [];
  let currentPage = "initial";
  let currentWidth = 0;
  let checkRuntimeErrors = true;
  page.on("console", (message) => {
    if (checkRuntimeErrors && message.type() === "error") {
      runtimeErrors.push(`${currentPage} at ${currentWidth}px: ${message.text()} (${message.location().url})`);
    }
  });
  page.on("pageerror", (error) => {
    if (checkRuntimeErrors) runtimeErrors.push(`${currentPage} at ${currentWidth}px: ${error.message}`);
  }
  );
  page.on("response", (response) => {
    if (checkRuntimeErrors && response.status() >= 400 && response.request().resourceType() !== "document") {
      runtimeErrors.push(
        `${currentPage} at ${currentWidth}px: ${response.status()} ${response.url()}`
      );
    }
  });

  for (const viewport of viewports) {
    currentWidth = viewport.width;
    await page.setViewportSize(viewport);

    for (const [pageName, path] of pages) {
      currentPage = pageName;
      checkRuntimeErrors = true;
      const response = await page.goto(path);
      expect(response?.status(), `${pageName} response at ${viewport.width}px`)
        .toBeLessThan(500);
      await expect(page.locator("body")).toBeVisible();

      if (path.includes("#sources")) {
        const sourceLinks = page.locator("#sources a[href^='http']");
        expect(await sourceLinks.count(), "compiled model source links").toBeGreaterThan(0);
        const missingUrls = await page.locator("#sources a").evaluateAll((links) =>
          links.filter((link) => !link.getAttribute("href")).length
        );
        expect(missingUrls, "source links without URLs").toBe(0);
      }

      const documentWidth = await page.evaluate(() =>
        Math.max(document.body.scrollWidth, document.documentElement.scrollWidth)
      );
      expect(
        documentWidth,
        `${pageName} overflows at ${viewport.width}px`
      ).toBeLessThanOrEqual(viewport.width + 1);
    }
  }

  expect(runtimeErrors, JSON.stringify(runtimeErrors, null, 2)).toEqual([]);

  for (const viewport of viewports) {
    currentPage = "not-found page";
    currentWidth = viewport.width;
    checkRuntimeErrors = false;
    await page.setViewportSize(viewport);
    const response = await page.goto(notFoundPath);
    expect(response?.status(), `not-found response at ${viewport.width}px`)
      .toBeLessThan(500);
    await expect(page.locator("body")).toBeVisible();

    const documentWidth = await page.evaluate(() =>
      Math.max(document.body.scrollWidth, document.documentElement.scrollWidth)
    );
    expect(documentWidth, `not-found page overflows at ${viewport.width}px`)
      .toBeLessThanOrEqual(viewport.width + 1);
  }
});


test("mobile menu fits short screens and closes on selection",async({page})=>{
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]){
  await page.setViewportSize(viewport);
  await page.goto("/sr");
  const menu=page.locator(".mobile-nav");
  await menu.locator("summary").click();
  await expect(menu).toHaveAttribute("open","");
  const nav=menu.locator("nav");
  await expect(nav).toBeVisible();
  const bounds=await nav.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(-1);
  expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(viewport.width+1);
  expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(viewport.height+1);
  await nav.locator("a").last().click();
  await expect(menu).not.toHaveAttribute("open","");
 }
});

test("expanded mobile tool panels do not widen the document",async({page})=>{
 for(const width of [320,360,390,430]){
  await page.setViewportSize({width,height:800});
  for(const route of ["/sr/budzet","/sr/napravi-od-onoga-sto-imas","/sr/za-udruzenja","/sr/modeli/tote-eps-lined","/en/budget"]){
   await page.goto(route);
   const details=page.locator(".budget-panel details, details.budget-panel, .workshop-panel details");
   await details.evaluateAll(elements=>elements.forEach(el=>{(el as HTMLDetailsElement).open=true;}));
   expect(await page.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)),route+" at "+width).toBeLessThanOrEqual(width+1);
  }
 }
});


test("section links keep their destination below enlarged sticky headers",async({page})=>{
 await page.setViewportSize({width:320,height:740});
 await page.emulateMedia({reducedMotion:"reduce"});
 await page.goto("/sr/modeli/nordic-quad-winter");
 await page.addStyleTag({content:".header-inner {min-height: 110px}"});
 await expect.poll(()=>page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-sticky-height")))).toBeGreaterThanOrEqual(110);
 const nav=page.locator(".model-subnav");
 const link=nav.locator('a[href="#sources"]');
 await link.focus();
 await page.keyboard.press("Enter");
 await expect(page.locator("#sources")).toBeFocused();
 await expect.poll(()=>page.evaluate(()=>{
  const section=document.getElementById("sources")!;
  const nav=document.querySelector(".model-subnav")!;
  return section.getBoundingClientRect().top-nav.getBoundingClientRect().bottom;
 })).toBeGreaterThanOrEqual(-1);
 await page.setViewportSize({width:844,height:390});
 await expect.poll(()=>page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-sticky-height")))).toBe(0);
});

test("mobile navigation Escape returns keyboard focus",async({page})=>{
 await page.setViewportSize({width:320,height:568});
 await page.goto("/en");
 const menu=page.locator(".mobile-nav"),summary=menu.locator("summary");
 await summary.focus();
 await page.keyboard.press("Enter");
 await expect(menu).toHaveAttribute("open","");
 await menu.locator("nav a").first().focus();
 await page.keyboard.press("Escape");
 await expect(menu).not.toHaveAttribute("open","");
 await expect(summary).toBeFocused();
});

test("mobile offline notice stays in document flow",async({page})=>{
 await page.setViewportSize({width:320,height:568});
 await page.goto("/sr");
 await page.evaluate(()=>{
  Object.defineProperty(navigator,"onLine",{configurable:true,value:false});
  window.dispatchEvent(new Event("offline"));
 });
 const notice=page.locator(".offline-status");
 await expect(notice).toBeVisible();
 expect(await notice.evaluate(el=>getComputedStyle(el).position)).toBe("relative");
 const button=notice.getByRole("button");
 expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
 await button.click();
 await expect(notice).toHaveCount(0);
});


test("technical diagrams scroll locally on narrow screens",async({page})=>{
 await page.setViewportSize({width:320,height:740});
 await page.goto("/sr/modeli/osb-economy-cat");
 const drawing=page.getByRole("region",{name:"Tehnički crtež, horizontalno skrolovanje"});
 await expect(drawing).toBeVisible();
 expect(await drawing.evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
 await drawing.focus();
 await expect(drawing).toBeFocused();
 await drawing.evaluate(el=>{el.scrollLeft=el.scrollWidth;});
 expect(await drawing.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
 await expect(page.locator(".drawing-text-equivalent th[scope=row]").first()).toBeVisible();
 const sheets=page.locator(".practical-sheet-list .sheet-diagram-scroll");
 expect(await sheets.count()).toBeGreaterThan(0);
 expect(await sheets.first().evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
 await page.goto("/en/models/nordic-quad-winter");
 const engineered=page.locator(".sheet-card .sheet-diagram-scroll").first();
 await expect(engineered).toBeVisible();
 expect(await engineered.evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});
