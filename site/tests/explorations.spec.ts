import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";

const tools = ["evolab", "hybrid-networks", "spatial-hex-lab", "hexagon-grid"];

for (const slug of tools) test(`${slug} runs from one file and keeps its settings in the address`, async ({ page }) => {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (/^https?:/.test(request.url())) requests.push(new URL(request.url()).pathname); });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/explorations/${slug}.html`);
  await expect(page.locator(".view canvas").first()).toBeVisible();
  await expect(page.locator("#say")).toContainText(/\S/);
  expect(requests.filter(path => path !== "/favicon.ico")).toEqual([`/explorations/${slug}.html`]);

  // a number in the text changes the run, and the address opens the same run again
  const number = page.locator('.setup input[type="range"]').first();
  const before = await number.inputValue();
  await number.focus();
  await page.keyboard.press("ArrowRight");
  await expect(number).not.toHaveValue(before);
  const value = await number.inputValue();
  await expect.poll(() => new URL(page.url()).hash).toContain(`=${value}`);
  const said = await page.locator("#say").textContent();
  await page.reload();
  await expect(number).toHaveValue(value);
  await expect(page.locator("#say")).toHaveText(said!);

  // time answers to the arrow keys and to the button
  const time = page.locator('.track input[type="range"]');
  await time.focus();
  await page.keyboard.press("Home");
  const start = Number(await time.inputValue());
  await page.locator(".play").click();
  await expect.poll(async () => Number(await time.inputValue())).toBeGreaterThan(start);
  expect(errors).toEqual([]);
});

test("The address keeps the settings on the website's own domain", async ({ page, request, baseURL }) => {
  const domain = readFileSync("public/CNAME", "utf8").trim();
  await page.route(`https://${domain}/**`, async route => {
    const path = new URL(route.request().url()).pathname;
    await route.fulfill({ response: await request.get(new URL(path, baseURL).href) });
  });
  for (const slug of tools) {
    await page.goto(`https://${domain}/explorations/${slug}.html`);
    const number = page.locator('.setup input[type="range"]').first();
    await number.focus();
    await page.keyboard.press("ArrowRight");
    const value = await number.inputValue();
    await expect.poll(() => new URL(page.url()).hash).toContain(`=${value}`);
  }
});

test("Explorations fit a phone and a wide screen in both themes", async ({ page }) => {
  for (const slug of tools)
    for (const width of [360, 1440])
      for (const colorScheme of ["light", "dark"] as const) {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await page.goto(`/explorations/${slug}.html`);
        await expect(page.locator("#say")).toContainText(/\S/);
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
      }
});

test("Explorations follow the theme of Home and lead back to it", async ({ page, request }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  for (const slug of tools) {
    await page.goto("about:blank");
    await page.goto(`/#${slug}`);
    const dialog = page.getByRole("dialog");
    const tool = dialog.frameLocator("iframe");
    await expect(tool.locator(".view canvas").first()).toBeVisible();
    await expect(tool.locator(".bar")).toBeHidden();
    const lamp = dialog.getByRole("button", { name: "Dark colours" });
    await lamp.click();
    await expect(tool.locator("html")).toHaveClass(/dark/);
    await expect(tool.locator("body")).toHaveCSS("background-color", "rgb(22, 11, 30)");
    await lamp.click();
    await expect(tool.locator("html")).not.toHaveClass(/dark/);

    await page.goto(`/explorations/${slug}.html`);
    await expect(page.getByRole("link", { name: "Back to the website" })).toHaveAttribute("href", "/#explorations");
    // the address that the tool had in earlier links
    expect(await (await request.get(`/blog/explore/${slug}/`)).text()).toContain(`url=/explorations/${slug}.html`);
  }
});
