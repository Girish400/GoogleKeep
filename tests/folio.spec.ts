import { test, expect } from "@playwright/test";
for (const width of [360, 820, 1440])
  test("Folio at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("./");
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await expect(button("Sign in with Google")).toBeVisible();
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    await button("New note").click();
    await page.getByLabel("Title", { exact: true }).fill("Field notes");
    await page
      .getByLabel("Note", { exact: true })
      .fill("<img src=x onerror=alert(1)>");
    await button("Done").click();
    await expect(page.locator("article img")).toHaveCount(0);
    await page.locator("article").click();
    await page
      .getByLabel("Note", { exact: true })
      .fill(
        "Walk the river trail before sunrise. Look for herons near the bridge.",
      );
    await button("Color").click();
    await button("sage").click();
    await button("Done").click();
    await button("Pin").click();
    await button("New checklist").click();
    await page.getByLabel("Title", { exact: true }).fill("Packing list");
    await button("Color").click();
    await button("honey").click();
    await page.getByLabel("List item 1").fill("Sketchbook");
    await button("Add item").click();
    await page.getByLabel("List item 2").fill("Pencils");
    await button("Done").click();
    await expect(page.locator("article")).toHaveCount(2);
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    if (width !== 820)
      await page.screenshot({ path: "test-results/screen-" + width + ".png" });
    await page.getByLabel("Search notes").fill("sketch");
    await expect(page.locator("article")).toHaveCount(1);
    await page.getByLabel("Search notes").fill("");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    await expect(page.locator("article")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
