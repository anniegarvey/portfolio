import { defineConfig } from "@playwright/test";
import {
  baseConfig,
  getPort,
  inPinnedImage,
  usePreinstalledChromium,
} from "./playwright.base.config";

const port = getPort();

export default defineConfig({
  ...baseConfig(port),
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Visual specs (`pnpm snapshots`) have the machine to themselves: on four
  // cores, as in CI, three workers halve the run and a fourth adds little.
  // Cloud containers have fewer cores, and the pre-commit hook runs vitest
  // alongside; five workers there starve the timing-sensitive tests.
  workers: inPinnedImage
    ? 3
    : process.env.CI
      ? 1
      : usePreinstalledChromium
        ? 2
        : 5,
});
