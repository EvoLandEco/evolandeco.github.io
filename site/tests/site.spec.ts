import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("The page for an unknown address reads well on phones and desktops in both themes", async ({ page }) => {
  for (const width of [320, 768, 1440])
    for (const colorScheme of ["light", "dark"] as const) {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/404.html");
      await expect(page.locator("h1")).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
    }
});

test("ATLAS has no menu and no links to other pages of the website", async ({ page }) => {
  await page.goto("/atlas/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByRole("navigation")).toHaveCount(0);
  const paths = await page.locator("a[href]").evaluateAll(links => links.map(link => new URL(link.getAttribute("href")!, location.href))
    .filter(url => url.origin === location.origin && url.pathname !== location.pathname).map(url => url.pathname));
  expect(paths).toEqual([]);
});

test("Home leads to ATLAS", async ({ page }) => {
  await page.goto("/");
  await page.locator('a[href="/atlas/"]').first().click();
  await expect(page).toHaveURL("/atlas/");
  await expect(page.getByRole("heading", { level: 1, name: "ATLAS" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute("content", /noindex/);
});

test("Earlier addresses lead to the place that has their content", async ({ page }) => {
  for (const [from, to] of [
    ["/about/", "/"], ["/research/", "/#research"], ["/research/evolutionary-inference/", "/#evonn"], ["/research/netforge/", "/#netforge"],
    ["/research/herdlink/", "/#herdlink"], ["/research/one-health/", "/#mosaic"], ["/publications/", "/#publications"], ["/software/", "/#tools"], ["/explorations/", "/#explorations"],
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

test("Theme button switches and remembers the selected appearance", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/404.html");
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
  await page.goto("/404.html");
  await page.getByRole("switch", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.locator("html")).not.toHaveAttribute("data-magicui-theme-vt", "active");
  await page.reload();
  await expect(page.getByRole("switch", { name: "Dark mode" })).toHaveAttribute("aria-checked", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("switch", { name: "Dark mode" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("The network at the top pauses outside the viewport and resumes on return", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/404.html");
  // The page is made tall enough for the network to leave the viewport.
  await page.addStyleTag({ content: "main { min-height: 250vh; }" });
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
