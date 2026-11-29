import {expect, test} from "@playwright/test";

test.describe("mobile prototype checklist", () => {
  test.use({
    reducedMotion: "reduce"
  });

  test("checklist items remain tappable after scrolling into view", async ({page}) => {
    await page.goto("/sr/modeli/nordic-quad-winter");
    const checkbox = page.getByLabel("Konstrukcija je stabilna na stvarnoj podlozi");
    await checkbox.scrollIntoViewIfNeeded();

    const geometry = await page.evaluate(() => {
      return {
        viewportWidth: window.visualViewport?.width ?? window.innerWidth,
        documentWidth: document.documentElement.scrollWidth
      };
    });

    await expect(checkbox).toBeVisible();
    expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth + 1);
    await checkbox.check();
    await expect(checkbox).toBeChecked();
  });
});


test("prototype draft persists valid checks and blocks invalid measurements",async({page})=>{
 await page.setViewportSize({width:320,height:740});
 await page.goto("/sr/modeli/nordic-quad-winter");
 const name=page.getByLabel("ID / naziv prototipa");
 const check=page.getByLabel("Konstrukcija je stabilna na stvarnoj podlozi");
 const rh=page.getByLabel("Unutrašnja relativna vlažnost (%)");
 const exportButton=page.getByRole("button",{name:"Izvezi JSON sa dokazima"});
 await name.fill("P-001");
 await check.check();
 await rh.fill("101");
 await expect(exportButton).toBeDisabled();
 await rh.fill("55.5");
 await expect(exportButton).toBeEnabled();
 await page.reload();
 await expect(name).toHaveValue("P-001");
 await expect(check).toBeChecked();
 await expect(rh).toHaveValue("55.5");
 const key=await page.evaluate(()=>Object.keys(localStorage).find(k=>k.startsWith("sapice:prototype-evidence:"))!);
 await page.evaluate(key=>localStorage.setItem(key,'{"checklist":{"structureStable":"false"}}'),key);
 await page.reload();
 await expect(page.getByText(/Izmene nisu sačuvane lokalno/)).toBeVisible();
 await expect(check).not.toBeChecked();
 await name.fill("New unsaved draft");
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe('{"checklist":{"structureStable":"false"}}');
});

test("build mode resumes incomplete step and preserves unreadable progress",async({page})=>{
 await page.setViewportSize({width:320,height:568});
 await page.goto("/sr/modeli/nordic-quad-winter");
 const checks=page.locator(".build-steps.interactive .step-check");
 await checks.first().click();
 await expect(checks.first()).toHaveAttribute("aria-pressed","true");
 await page.reload();
 await expect(checks.first()).toHaveAttribute("aria-pressed","true");
 await page.getByRole("button",{name:"Režim izrade"}).click();
 const dialog=page.getByRole("dialog");
 await expect(dialog.locator(".kicker")).toContainText("Korak 2 /");
 await expect(dialog.getByRole("checkbox")).not.toBeChecked();
 await page.keyboard.press("Escape");
 await expect(dialog).toHaveCount(0);
 const key=await page.evaluate(()=>Object.keys(localStorage).find(k=>k.startsWith("sapice:build:"))!);
 await page.evaluate(key=>localStorage.setItem(key,"{broken"),key);
 await page.reload();
 await expect(page.getByText(/Napredak nije sačuvan lokalno/)).toBeVisible();
 await checks.first().click();
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe("{broken");
});
