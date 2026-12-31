import photography from "../src/content-data/photography-public.json";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const album = photography.albums.find(entry => entry.countrySlug === "norway")!;
const own = ["/photography/", `${album.href}/`, `${album.photos[0].href}/`, "/photography/2024-02/"];
const id = (index: number) => album.photos[index].id;

test.beforeEach(async ({ page }) => {
  await page.route(/qtj-photos.*\.webp/, route => route.fulfill({ contentType: "image/svg+xml",
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450"><rect width="600" height="450" fill="#5a7da8"/></svg>' }));
});
const dialog = (page: Page) => page.getByRole("dialog", { name: "Footprint", exact: true });
async function openOnHome(page: Page) {
  await page.goto("/");
  await page.locator("#footprint").getByRole("link", { name: "Open", exact: true }).click();
  await expect(dialog(page).getByRole("heading", { level: 1 })).toHaveText("383 photographs from 35 countries");
}

test("Footprint reads well on phones and desktops in both themes", async ({ page }) => {
  for (const [width, height] of [[320, 640], [390, 844], [768, 1000], [1440, 900]])
    for (const colorScheme of ["light", "dark"] as const)
      for (const route of own) {
        await page.setViewportSize({ width, height });
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await page.goto(route);
        await expect(page.locator("h1").first()).toBeVisible();
        await expect.poll(() => page.evaluate(() => [document.documentElement, document.querySelector(".hall")!].every(element => element.scrollWidth <= element.clientWidth))).toBe(true);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), `${route} ${width} ${colorScheme}`).toEqual([]);
      }
});

test("Pages of Footprint lead to its other pages and back to the website", async ({ page }) => {
  for (const route of own) {
    await page.goto(route);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    const paths = await page.locator("a[href]").evaluateAll(links => [...new Set(links.map(link => link.getAttribute("href")!))]);
    expect(paths.filter(path => !/^\/photography\//.test(path)), route).toEqual(["/#footprint"]);
  }
  await page.getByRole("link", { name: "Back to the website" }).click();
  await expect(page).toHaveURL("/#footprint");
  await expect(page.locator("#footprint")).toBeInViewport();
});

test("Footprint opens over Home, down to a photograph and back up", async ({ page }) => {
  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    await page.emulateMedia({ reducedMotion });
    await openOnHome(page);
    const footprint = dialog(page), photo = footprint.locator(".viewer");
    await expect(page).toHaveURL("/#footprint/world");
    await expect(footprint.getByRole("button", { name: "Back to the website" })).toBeFocused();
    await expect(page.locator("main")).toHaveAttribute("inert", "");
    await footprint.locator(".names").getByRole("link", { name: "Norway" }).click();
    await expect(page).toHaveURL("/#footprint/norway");
    await expect(footprint.locator(".intro h1")).toHaveText("Norway");
    await expect(footprint.locator(".tile")).toHaveCount(album.photos.length);
    await footprint.locator(".tile").first().focus();
    await page.keyboard.press("Enter");
    await expect(photo.getByRole("heading")).toHaveText(album.photos[0].caption!);
    await expect(page).toHaveURL(`/#footprint/norway/${id(0)}`);
    await page.keyboard.press("ArrowRight");
    await expect(photo.getByRole("heading")).toHaveText(album.photos[1].caption!);
    await page.keyboard.press("Escape");
    await expect(photo).toBeHidden();
    await expect(footprint.locator(".tile").nth(1)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(footprint.locator(".intro h1")).toHaveText("383 photographs from 35 countries");
    await page.keyboard.press("Escape");
    await expect(footprint).toHaveCount(0);
    await expect(page).toHaveURL("/");
    await expect(page.locator("#footprint .knock")).toBeFocused();
    await expect(page.locator("main")).not.toHaveAttribute("inert");
    await page.goForward();
    await page.goForward();
    await expect(footprint.locator(".intro h1")).toHaveText("Norway");
    await footprint.getByRole("button", { name: "Back to the website" }).click();
    await expect(footprint).toHaveCount(0);
    await expect(page).toHaveURL("/");
  }
});

test("A country on the map of Home opens its album", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const map = page.locator("#footprint .orb"), line = page.locator("#footprint .read");
  await map.scrollIntoViewIfNeeded();
  await expect(line).toHaveText("Italy, 44 photographs from 2023 to 2026. Open the album");
  await map.locator('.eye[tabindex="0"]').focus();
  await page.keyboard.press("ArrowUp");
  await expect(line).not.toContainText("Italy");
  await map.getByRole("link", { name: /^Tanzania/ }).hover();
  await expect(line).toHaveText("Tanzania, 16 photographs from 2026. Open the album");
  await expect(map.locator(".flag")).toHaveText("Tanzania");
  await map.getByRole("link", { name: /^Tanzania/ }).click();
  await expect(dialog(page).locator(".intro h1")).toHaveText("Tanzania");
  await dialog(page).getByRole("link", { name: "All countries" }).click();
  await expect(dialog(page).locator(".intro h1")).toHaveText("383 photographs from 35 countries");
});

test("A finger first chooses a country and then opens it", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, reducedMotion: "reduce", baseURL });
  const page = await context.newPage();
  await page.goto("/");
  const map = page.locator("#footprint .orb"), russia = map.getByRole("link", { name: /^Russia/ });
  await russia.scrollIntoViewIfNeeded();
  await expect(map.locator(".flag")).toHaveText("Italy");
  await russia.tap();
  await expect(map.locator(".flag")).toHaveText("Russia");
  await expect(page).toHaveURL("/");
  await russia.tap();
  await expect(dialog(page).locator(".intro h1")).toHaveText("Russia");
  await dialog(page).locator(".tile").first().tap();
  await expect(dialog(page).locator(".viewer")).toBeVisible();
  await context.close();
});

test("A month joins its countries on the map and has its photographs together", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/photography/");
  const month = page.getByRole("link", { name: /^February 2024/ });
  await month.hover();
  await expect(page.locator(".tale")).toHaveText("February 2024: Morocco, Portugal, France and Monaco");
  await expect(page.locator(".eye.on")).toHaveCount(4);
  await expect(page.locator(".way circle")).toHaveCount(4);
  await month.click();
  await expect(page).toHaveURL("/photography/2024-02/");
  await expect(page.locator(".photos h2")).toHaveText([/^Morocco, 9–10/, /^Portugal, 11–13/, /^France, 15–17/, /^Monaco, 17/, /^France, 18/]);
  await page.locator(".tile").nth(5).click();
  await expect(page).toHaveURL(/\/photography\/morocco\/photo-[0-9a-f]{16}\/$/);
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/\/photography\/portugal\/photo-[0-9a-f]{16}\/$/);
  await page.goBack();
  await expect(page).toHaveURL("/photography/2024-02/");
  await expect(page.locator(".intro h1")).toHaveText("February 2024");
});

test("Links open an album or a photograph directly", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/#footprint/norway/${id(1)}`);
  await expect(dialog(page).locator(".viewer").getByRole("heading")).toHaveText(album.photos[1].caption!);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/#footprint/norway");
  await dialog(page).getByRole("button", { name: "Back to the website" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator("#footprint")).toBeInViewport();
  await page.goto(`${album.photos[1].href}/`);
  await expect(page.locator(".viewer h1")).toHaveText(album.photos[1].caption!);
  await page.getByRole("link", { name: "Next photograph" }).click();
  await expect(page).toHaveURL(`${album.photos[2].href}/`);
  await page.getByRole("link", { name: "Close, back to Norway" }).click();
  await expect(page).toHaveURL(`${album.href}/`);
  await expect(page.locator(".tile").nth(2)).toBeFocused();
  await page.reload();
  await expect(page.locator(".intro h1")).toHaveText("Norway");
});

test("Footprint opens without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  for (const route of own) {
    await page.goto(route);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("main img").first()).toBeAttached();
  }
  await page.goto("/photography/");
  await page.getByRole("link", { name: "Norway", exact: true }).click();
  await page.locator(".tile").first().click();
  await expect(page.locator("h1")).toHaveText(album.photos[0].caption!);
  await context.close();
});

test("The switch for light and dark works on the pages of Footprint", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/photography/");
  const lamp = page.getByRole("button", { name: "Dark colours" });
  await expect(lamp).toHaveAttribute("aria-pressed", "false");
  await lamp.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
