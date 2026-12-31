import photography from "../src/content-data/photography-public.json";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const first = photography.albums[0];
const footprint = ["/photography/", first.href + "/", first.photos[0].href + "/"];

test("Footprint reads well on phones and desktops in both themes", async ({ page }) => {
  for (const width of [320, 768, 1440])
    for (const colorScheme of ["light", "dark"] as const)
      for (const route of [...footprint, "/404.html"]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await page.goto(route);
        await expect(page.locator("h1")).toBeVisible();
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
      }
});

test("ATLAS and Footprint have no menu and no links to other pages of the website", async ({ page }) => {
  for (const [route, own] of [["/atlas/", /^\/atlas\//], ...footprint.map(path => [path, /^\/photography(\/|#|$)/])] as [string, RegExp][]) {
    await page.goto(route);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByRole("navigation")).toHaveCount(0);
    const paths = await page.locator("a[href]").evaluateAll(links => links.map(link => new URL(link.getAttribute("href")!, location.href))
      .filter(url => url.origin === location.origin && url.pathname !== location.pathname).map(url => url.pathname));
    expect(paths.filter(path => !own.test(path)), route).toEqual([]);
  }
});

test("Home leads to ATLAS and Footprint", async ({ page }) => {
  for (const [path, heading] of [["/atlas/", "ATLAS"], ["/photography/", "Footprint"]]) {
    await page.goto("/");
    await page.locator(`a[href="${path}"]`).first().click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute("content", /noindex/);
  }
});

test("Earlier addresses lead to the place that has their content", async ({ page }) => {
  for (const [from, to] of [
    ["/about/", "/"], ["/research/", "/#research"], ["/research/evolutionary-inference/", "/#evonn"], ["/research/netforge/", "/#netforge"],
    ["/research/herdlink/", "/#herdlink"], ["/research/one-health/", "/#mosaic"], ["/publications/", "/#publications"], ["/software/", "/#tools"],
    ["/blog/explore/evolab/", "/explorations/evolab.html"], ["/blog/explore/hybrid-networks/", "/explorations/hybrid-networks.html"],
    ["/blog/explore/spatial-hex-lab/", "/explorations/spatial-hex-lab.html"], ["/blog/explore/hexagon-grid/", "/explorations/hexagon-grid.html"],
  ]) {
    await page.goto(from);
    await expect(page, from).toHaveURL(to);
    const section = to.split("#")[1];
    if (section) await expect(page.locator(`#${section}`)).toBeInViewport();
    else await expect(page.locator("h1")).toBeVisible();
  }
});

test("Unknown addresses show a page that leads to Home", async ({ page, request }) => {
  for (const path of ["/no-such-page/", "/research/not-a-project/", "/photography/private-album/", "/photography/sample-light/unknown/"])
    expect((await request.get(path)).status(), path).toBe(404);
  await page.goto("/404.html");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  await page.getByRole("link", { name: "Go to the homepage" }).click();
  await expect(page).toHaveURL("/");
});

test("Footprint opens without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  for (const route of footprint) {
    await page.goto(route);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("main img").first()).toBeAttached();
  }
  await context.close();
});

test("Gallery modal, history, keyboard, focus and direct image routes", async ({ page }) => {
  await page.goto(first.href);
  const link = page.locator("[data-photo-link]").first();
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("photo-viewer")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(first.photos[0].id));
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(new RegExp(first.photos[1].id));
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("photo-viewer")).not.toBeVisible();
  await expect(link).toBeFocused();
  await page.goForward();
  await expect(page.getByTestId("photo-viewer")).toBeVisible();
  await page.reload();
  await expect(page.locator("h1")).toHaveText(first.photos[1].caption!);
  await expect(page.getByTestId("photo-viewer")).toHaveCount(0);
  await page.goto("/photography/");
  expect(await page.locator('[data-testid="signature-dotted-map"] circle').count()).toBeGreaterThan(1000);
  await expect(page.locator("animate")).toHaveCount(0);
});

test("Album search", async ({ page }) => {
  await page.goto("/photography/");
  await page.getByLabel("Search collections").fill("zz-no-album");
  await expect(page.locator("[data-album-id]:visible")).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText("No matching albums");
  await page.getByRole("button", { name: "Reset search" }).click();
  await expect(page.locator("[data-album-id]:visible")).toHaveCount(photography.albums.length);
});

test("Theme button switches and remembers the selected appearance", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/photography/");
  const toggle = page.getByRole("switch", { name: "Dark mode" });
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await toggle.click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("Animated theme switcher persists the selected theme", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference", colorScheme: "light" });
  await page.goto("/photography/");
  await page.getByRole("switch", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.locator("html")).not.toHaveAttribute("data-magicui-theme-vt", "active");
  await page.reload();
  await expect(page.getByRole("switch", { name: "Dark mode" })).toHaveAttribute("aria-checked", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("switch", { name: "Dark mode" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("Country map pins and albums are linked and covers show a lens", async ({ page }) => {
  await page.goto("/photography/");
  const albums = photography.albums;
  await expect(page.locator(".album-caption h3")).toHaveText(albums.map(album => album.title));
  const pins = page.locator(".collection-pin");
  await expect(pins).toHaveCount(photography.countries.length);
  await expect(page.locator('.collection-pin[data-pending="true"]')).toHaveCount(10);
  await page.locator("#map-JP").focus();
  await expect(page.locator('.atlas-pin-label[data-active="true"]')).toHaveText("Japan");
  await expect(page.locator("#map-JP")).not.toHaveAttribute("href");
  for (const album of albums) await expect(page.locator(`#map-${album.countryCode}`)).toHaveAttribute("href", album.href);
  const czech = page.locator("#map-CZ");
  await czech.hover();
  const label = page.locator('.map-label-layer .atlas-pin-label[data-active="true"]');
  await expect(label).toHaveText("Czech Republic");
  await expect(label).toHaveCSS("opacity", "1");
  expect(await czech.evaluate(pin => Boolean(pin.compareDocumentPosition(document.querySelector(".map-label-layer")!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await czech.focus();
  await page.getByRole("heading", { name: "Country albums" }).hover();
  await expect(label).toHaveText("Czech Republic");
  await page.locator("#map-NL").focus();
  await expect(page.locator("#map-NL")).toHaveAttribute("data-selected", "true");
  const card = page.locator(".album-card").first();
  await card.locator(".album-lens").hover({ position: { x: 120, y: 110 } });
  await expect(card.locator(".album-lens-overlay")).toBeVisible();
  await card.click();
  await expect(page).toHaveURL(new RegExp(albums[0].href));
  await page.getByRole("link", { name: "Back to the map", exact: false }).click();
  await expect(page).toHaveURL(new RegExp(`#map-${albums[0].countryCode}$`));
});

test("Image placeholders cover delayed downloads and viewer navigation", async ({ page }) => {
  let release: () => void = () => {};
  let pending = new Promise<void>(resolve => { release = resolve; });
  await page.route(/qtj-photos.*\.webp/, async route => {
    await pending;
    await route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#315ba6"/></svg>' });
  });
  for (const [url, selector] of [["/photography/", ".album-lens > img"], [first.href, ".photo-tile img"]]) {
    pending = new Promise<void>(resolve => { release = resolve; });
    await page.goto(url, { waitUntil: "domcontentloaded" });
    const image = page.locator(selector).first();
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute("data-image-loading", "true");
    expect(await image.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThan(30);
    release();
    await expect(image).not.toHaveAttribute("data-image-loading");
  }
  for (const next of [false, true]) {
    pending = new Promise<void>(resolve => { release = resolve; });
    if (next) await page.getByRole("button", { name: "Next photo" }).click();
    else await page.locator("[data-photo-link]").first().click();
    const image = page.locator(".viewer-photo img");
    await expect(image).toHaveAttribute("data-image-loading", "true");
    release();
    await expect(image).not.toHaveAttribute("data-image-loading");
  }
});

test("The network at the top pauses outside the viewport and resumes on return", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/photography/");
  const network = page.locator(".top-network");
  await expect(network).toHaveAttribute("data-playing", "true");
  await page.locator("footer").scrollIntoViewIfNeeded();
  await expect(network).toHaveAttribute("data-playing", "false");
  await expect(network.locator(".network-node").first()).toHaveCSS("animation-play-state", "paused");
  await page.evaluate(() => scrollTo(0, 0));
  await expect(network).toHaveAttribute("data-playing", "true");
  await expect(network.locator(".network-node").first()).toHaveCSS("animation-play-state", "running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(network).toHaveAttribute("data-playing", "false");
});
