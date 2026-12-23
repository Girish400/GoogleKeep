import { test, expect } from "@playwright/test";
for (const width of [360, 1440])
  test("Assistant context and checklist " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    let sent: string[] = [];
    const draft = {
      title: "Picnic",
      body: "Pack lunch",
      labels: ["Food"],
      items: ["Apples"],
      tasks: [],
      reminder: "",
      trip: null,
    };
    await page.route("http://127.0.0.1:8787/**", async (r) => {
      const headers = {
        "access-control-allow-origin": "*",
        "access-control-allow-private-network": "true",
        "access-control-allow-headers": "*",
      };
      if (r.request().url().endsWith("/status"))
        return r.fulfill({
          headers,
          json: { configured: true, remaining: 5 },
        });
      sent = r.request().postDataJSON().context;
      return r.fulfill({
        headers,
        json: { draft, remaining: 4, sources: {} },
      });
    });
    await page.goto("./");
    const btn = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await btn("New note").click();
    await page.getByLabel("Title", { exact: true }).fill("Personal");
    await btn("Done").click();
    if (width < 820) await btn("Menu").click();
    await btn("Ask Folio").click();
    const panel = page.getByRole("dialog");
    await panel.getByRole("button", { name: "Food" }).click();
    await panel.getByRole("button", { name: "Ask Folio" }).click();
    await expect(panel.getByText("Pack lunch")).toBeVisible();
    expect(sent).toEqual([]);
    await expect(page.locator("article")).toHaveCount(1);
    await panel.getByText("Save checklist").click();
    await btn("Done").click();
    await expect(page.getByText("Apples", { exact: true })).toBeVisible();
    await expect(page.locator("article")).toHaveCount(2);
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
  });
