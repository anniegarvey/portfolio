# Visual snapshots

A snapshot should change only when the thing it shows has changed. If a PR
rewrites PNGs that have nothing to do with it, fix the spec, don't commit the
churn.

## Writing a spec

- **Import `test` and `expect` from `./visual-test`**, not `@playwright/test`
  (Biome enforces this). That gives every test the fixes below.
- **Dates:** the browser's clock is pinned to 10:00 on `TODAY` from
  `../utils/mocks`, a fixed day in visual runs. Seed data with `TODAY` and
  `YESTERDAY`, never `new Date()`. For another day or time, call
  `page.clock.setFixedTime` before `page.goto`. Don't mask dates: a mask is as
  wide as the text under it, so a longer date still moves the snapshot.
- **Snapshot the smallest element that shows the feature.** Every full-page or
  whole-day-plan snapshot changes with everything on it.
- **Wait for the saved state, not just the page.** Pages are server-rendered
  empty and fill in on load, so wait for something only the seeded data shows.
- **Use `mask` only** for something that can't be pinned.

## What `visual-test` does

- Pins the clock (above).
- Moves the captured element onto whole pixels, so a change higher up the page
  can't resize it by a pixel or redraw its text.
- Hides everything around the element, so nothing shows behind rounded corners
  or over its edges (`screenshot.css`, which also hides Next's dev badge).

## Tolerance

`maxDiffPixels: 20` in `playwright.base.config.ts` is meant for stray
antialiased pixels. Changing one word moves about 300 and one small icon about
100, so a looser limit would let real changes through unnoticed.

## After `pnpm snapshots --update-snapshots`

Look at `git status` and open the changed PNGs. Each one should show something
your PR changed. To check one spec, use `pnpm snapshots -g "part of its title"`.
