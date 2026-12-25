import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { chromium, devices } from "@playwright/test";

export function getPort(): string {
  if (process.env.CI) return "3000";
  if (existsSync(".port")) return readFileSync(".port", "utf8").trim();
  return execFileSync("node", ["scripts/pick-port.js"]).toString().trim();
}

// Claude's cloud containers preinstall a Chromium that may not match the
// pinned Playwright version (and block browser downloads). Fall back to it
// only when Playwright's own browser is missing, so local runs are unchanged.
const PREINSTALLED_CHROMIUM = "/opt/pw-browsers/chromium";

export const usePreinstalledChromium =
  !existsSync(chromium.executablePath()) && existsSync(PREINSTALLED_CHROMIUM);

// Screenshots only match inside the official Playwright image for the pinned
// version, so the visual specs run only there (via `pnpm snapshots`).
export const inPinnedImage = !!process.env.PLAYWRIGHT_PINNED_IMAGE;

export function baseConfig(port: string) {
  return {
    ...(!inPinnedImage && { testIgnore: "**/visual/**" }),
    // Screenshots and text-width checks are tuned to the pinned browser's
    // rendering, which the preinstalled one doesn't reproduce.
    ...(usePreinstalledChromium && {
      ignoreSnapshots: true,
      grepInvert: /@pinned-browser/,
    }),
    expect: {
      toHaveScreenshot: {
        stylePath: "e2e/visual/screenshot.css",
        // Absorbs a stray antialiased pixel or two. Measured on past PRs:
        // rendering noise was up to 16 pixels, and the smallest real change
        // (one icon) was about 100. Don't raise it to get a snapshot passing.
        maxDiffPixels: 20,
      },
    },
    fullyParallel: true,
    reporter: [["html", { open: "never" }]] as [["html", { open: string }]],
    use: {
      baseURL: `http://localhost:${port}`,
      trace: "on-first-retry" as const,
      screenshot: "only-on-failure" as const,
      // Tests start as someone who has seen the planner's welcome screens;
      // e2e/energy-planner/intro clears this to see them
      storageState: {
        cookies: [],
        origins: [
          {
            origin: `http://localhost:${port}`,
            localStorage: [
              { name: "energy-planner-intro-seen", value: "true" },
              // A returning visitor, so the day-one wellness note stays out
              // of the way, with tips off (e2e/energy-planner/tips turns
              // them on)
              { name: "energy-planner-visit-count", value: "1" },
              { name: "energy-planner-last-visit", value: "2000-01-01" },
              { name: "energy-planner-tips", value: "off" },
            ],
          },
        ],
      },
    },
    projects: [
      {
        name: "chromium",
        use: {
          ...devices["Desktop Chrome"],
          launchOptions: usePreinstalledChromium
            ? { executablePath: PREINSTALLED_CHROMIUM }
            : {},
        },
      },
    ],
    webServer: {
      command: `PORT=${port} pnpm exec next dev`,
      url: `http://localhost:${port}`,
      reuseExistingServer: !process.env.CI,
    },
  };
}
