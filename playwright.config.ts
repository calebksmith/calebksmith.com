import { defineConfig, devices } from "@playwright/test";

/**
 * The site in real browsers: Chrome, Firefox and Safari's engine, on a desktop
 * and a phone, against the production build.
 *
 * The homepage map and the case studies are the parts most likely to work in
 * one browser and not the next, so the paths people take through them run in
 * all three. What a page weighs and how accessible it is don't depend on the
 * browser, so those run once, in Chrome.
 */
const PORT = 4174;
const ONCE = /(budget|accessibility)\.spec\.ts/;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // The test machine has two processors, and half of them is one.
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    { name: "chrome", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"], testIgnore: ONCE },
    { name: "safari", use: devices["Desktop Safari"], testIgnore: ONCE },
    { name: "android", use: devices["Pixel 7"], testIgnore: ONCE },
    { name: "iphone", use: devices["iPhone 15"], testIgnore: ONCE },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
