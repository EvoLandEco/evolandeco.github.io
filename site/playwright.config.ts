import { defineConfig } from "@playwright/test";
const origin = "http://127.0.0.1:3000";
export default defineConfig({
  timeout: 180000,
  testDir: "tests",
  testMatch: "*.spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", testMatch: "atlas-relationship-motion.spec.ts", use: { browserName: "webkit", deviceScaleFactor: 3, isMobile: true, hasTouch: true, actionTimeout: 30000 } },
  ],
  reporter: [["list"], ["json", { outputFile: "evidence/browser-tests.json" }]],
  webServer: process.env.CI ? {
    command: "python3 -m http.server 3000 --bind 127.0.0.1 --directory out",
    url: origin,
    reuseExistingServer: false,
  } : undefined,
  use: {
    actionTimeout: 10000,
    baseURL: origin,
    // ATLAS opens as a page, also in a large window. The tests of its opening in full screen clear this.
    storageState: { cookies: [], origins: [{ origin, localStorage: [{ name: "atlas-view", value: "page" }] }] },
    browserName: "chromium",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    trace: "retain-on-failure",
  },
});
