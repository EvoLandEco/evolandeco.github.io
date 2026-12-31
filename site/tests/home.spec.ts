import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("Home reads well at every width and in both themes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const width of [320, 768, 1440])
    for (const colorScheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Tianjian Qin");
      // the figures below the opening are drawn while the browser is free
      await expect(page.locator("#footprint .eye").first()).toBeAttached();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
    }
  expect(errors).toEqual([]);
});

test("Every figure of Home is as wide as its place", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await expect(page.locator("#footprint .eye").first()).toBeAttached();
    // "flow" lies between two columns of buttons and "rings" shares its place with text
    const narrow = await page.locator("svg[id]").evaluateAll(figures => figures.filter(figure => {
      const place = figure.parentElement!.getBoundingClientRect().width;
      return !["flow", "rings"].includes(figure.id) && figure.getBoundingClientRect().width < place - 1;
    }).map(figure => figure.id));
    expect(narrow, `${width} pixels`).toEqual([]);
    expect((await page.locator("#rings").boundingBox())!.width).toBeGreaterThan(300);
  }
});

test("Home offers the CV at the top and again in the bar", async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const large = page.locator("#cta");
  await expect(large).toBeVisible();
  const href = await large.getAttribute("href");
  const pdf = await request.get(new URL(href!, page.url()).href);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  await page.locator("#publications").scrollIntoViewIfNeeded();
  await expect(page.locator("#bar .get")).toBeVisible();
});

test("Home opens without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const id of ["research", "tools", "publications", "explorations", "career", "funding", "teaching"])
    await expect(page.locator(`#${id} h2`).first()).toBeVisible();
  await context.close();
});

test("An exploration opens over Home and leads back to it", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const [width, height] of [[1440, 900], [390, 844]])
    for (const colorScheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/");
      const link = page.locator("#hybrid-networks h3 a");
      await link.click();
      const tool = page.getByRole("dialog", { name: "Hybrid network simulator" });
      await expect(tool.frameLocator("iframe").locator("#say")).toContainText(/movements/);
      await expect(page).toHaveURL(/\/#hybrid-networks$/);
      expect(await tool.boundingBox()).toEqual({ x: 0, y: 0, width, height });
      // the page behind it cannot be reached
      await expect(page.locator("#research")).toHaveAttribute("inert");
      const back = tool.getByRole("button", { name: "Back to the website" });
      await expect(back).toBeFocused();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
      await back.click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page).toHaveURL(/\/$/);
      await expect(link).toBeFocused();
      await expect(page.locator("#research")).not.toHaveAttribute("inert");
    }
  expect(errors).toEqual([]);
});

test("Escape, the browser's way back and a direct link work for the explorations", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const dialog = page.getByRole("dialog");
  await page.locator("#evolab h3 a").click();
  await expect(dialog).toHaveAccessibleName("EvoLab");
  await dialog.frameLocator("iframe").locator(".play").focus();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.locator("#evolab h3 a").click();
  await dialog.getByRole("button", { name: "Hexagon grid" }).click();
  await expect(dialog).toHaveAccessibleName("Hexagon grid simulation");
  await expect(page).toHaveURL(/#hexagon-grid$/);
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await page.goto("about:blank");
  await page.goto("/#spatial-hex-lab");
  await expect(dialog).toHaveAccessibleName("Spatial Hex Lab");
  await expect(dialog.frameLocator("iframe").locator("#say")).toContainText(/individuals/);
  await dialog.getByRole("button", { name: "Back to the website" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator("#spatial-hex-lab")).toBeInViewport();
});

test("The theme chosen on Home holds on the other pages", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Dark colours" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/404.html");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.goto("/photography/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/explorations/evolab.html");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("Home leads to the site's own pages", async ({ page }) => {
  await page.goto("/");
  const links = await page.locator('a[href^="/"]').evaluateAll(all => [...new Set(all.map(a => a.getAttribute("href")!))]);
  for (const path of ["/atlas/", "/photography/", "/explorations/evolab.html", "/explorations/hybrid-networks.html", "/explorations/spatial-hex-lab.html", "/explorations/hexagon-grid.html"])
    expect(links).toContain(path);
  for (const path of links) expect((await page.request.get(path)).status(), path).toBe(200);
});
