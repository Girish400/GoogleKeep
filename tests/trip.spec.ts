import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
for (const width of [360, 820, 1440])
  test("Day trip and meal plan at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 960 });
    await page.goto("./");
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await page.getByLabel("Search notes").waitFor();
    if (await button("Menu").isVisible()) await button("Menu").click();
    await button("Day trips").click();
    const fill = (label: string, value: string) =>
      page.getByLabel(label, { exact: true }).fill(value);
    await fill("Trip title", "Lakeside getaway");
    await fill("Date", "2028-06-12");
    await fill("Starting point", "Town square");
    await fill("Budget", "70");
    await fill("Time 1", "09:30");
    await fill("Place 1", "Cedar trail");
    await fill("Cost 1", "10");
    await button("Add stop").click();
    await fill("Time 2", "14:30");
    await fill("Place 2", "Lake overlook");
    await button("Add meal").click();
    await fill("Meal time 1", "12:30");
    await fill("Menu 1", "Wraps and fresh fruit");
    await fill("Meal location 1", "Picnic area");
    await fill("Dietary notes 1", "Vegetarian");
    await fill("Meal cost 1", "22.50");
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    await button("Preview itinerary").click();
    await expect(page.locator(".trip-summary")).toContainText("Vegetarian");
    await expect(page.locator(".trip-total")).toContainText("37.50 remaining");
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    const total = page.locator(".trip-total strong").first();
    expect(
      await total.evaluate(
        (n) =>
          n.getBoundingClientRect().height /
          parseFloat(getComputedStyle(n).lineHeight),
      ),
    ).toBeLessThan(1.5);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: "test-results/planner-" + width + ".png",
      fullPage: true,
    });
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      button("Download itinerary").click(),
    ]);
    const text = await readFile(await file.path(), "utf8");
    expect(text).toContain("Wraps and fresh fruit");
    expect(text).toContain("32.50");
  });
