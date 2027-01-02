#!/usr/bin/env node
// check-theme-tokens.mjs — guards against theme-breaking colour tokens.
//
// Flags an *extreme-end* neutral token (grey 50–300 at the light end, or
// 700–950 at the dark end) used as a `border*` / `background*` value WITHOUT
// light-dark(). Such a value only looks right in one theme: a light-grey
// border becomes a bright hairline in dark mode, and a dark-grey surface
// vanishes in light mode. This was the single most common defect in the
// energy-planner a11y audit.
//
// Mid greys (400/500/600) are perceptually neutral and read acceptably in
// both themes, so they're allowed as deliberate theme-static values (e.g. the
// grey-500 input borders that clear 3:1 contrast in light and dark alike).
//
// Why a bespoke check: these styles live inside next-yak tagged templates, so
// Biome (and CSS linters) never see them as CSS. This is a line-level lint
// over the template source — good enough because the codebase formats each
// declaration on one line, and multi-line light-dark() calls carry the
// `border`/`background` keyword on the same line as `light-dark(`.
//
// It also flags:
//
// - `var(--color-…)` with a name globals.css doesn't define. The browser drops
//   the declaration without a word, so the text falls back to its parent's
//   colour.
// - A white light-mode `background*`. It ignores the visitor's colour theme;
//   var(--surface) is white by default and follows the theme.
// - A `font-family` set by name, so the text drops out of the site's fonts.
// - A grey or focus outline that globals.css has a name for, written out by
//   shade: --ink*, --divider, --edge, --field-border and --focus.
// - An input, select or textarea with a border of its own, instead of the
//   shared ones in components/Field.
//
// - In the areas listed in STEPPED, a corner or text size that isn't one of the
//   --radius-* and --text-* steps.
//
// Usage:
//   node scripts/check-theme-tokens.mjs                # scan all of src/
//   node scripts/check-theme-tokens.mjs a.tsx b.tsx    # scan given files
//
// Escape hatch: add `/* theme-static */` on the offending line to allow a
// deliberate single-theme value. The birthday pages keep their own look.

import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const EXTREME_GREY = /var\(--color-grey-(?:50|100|200|300|700|800|900|950)\)/;
// A border / background CSS declaration (property followed by a colon).
// `[a-z-]*` keeps this from matching camelCase JS like `backgroundColor:`.
const DECLARATION = /\b(?:border|background)[a-z-]*\s*:/;
const WHITE_BACKGROUND =
  /\bbackground[a-z-]*\s*:\s*(?:light-dark\(\s*)?(?:white|#fff(?:fff)?)\b/i;
const COLOUR_TOKEN = /var\((--color-[a-z0-9-]+)\s*[,)]/g;
const OTHER_FONT = /\bfont-family\s*:(?!\s*(?:inherit|var\(|monospace))/;
/** Shades that globals.css has a name for. */
const NAMED = [
  [
    /(?<![\w-])color\s*:\s*(?:light-dark\(\s*)?var\(--color-grey-(?:500|600|700|800|900)\)(?:;|, var\(--color-grey-)/,
    "--ink, --ink-muted or --ink-quiet",
  ],
  [
    /\bborder[a-z-]*\s*:[^;]*light-dark\(var\(--color-grey-(?:200|300)\), var\(--color-grey-(?:600|700|800)\)\)/,
    "--divider or --edge",
  ],
  [/\bborder[a-z-]*\s*:[^;]*solid var\(--color-grey-500\)/, "--field-border"],
  [/\boutline\s*:[^;]*solid var\(--color-/, "--focus"],
];
const FIELD = /styled\.(?:input|select|textarea)\b[^`]*`([^`]*)`/g;
const OWN_BORDER = /\bborder\s*:\s*[\d.]+px/;
/** Areas already moved to the shared corner and text steps. */
const STEPPED =
  /src\/(?:app\/energy-planner|components\/(?:bonsai|energy-planner|glade|meadowmere|Button|Field|Modal|PageHeader|RestartGame|Select|Skeleton|Tabs|Toggletip))\//;
const STEPS = [
  [
    /\bborder-radius\s*:(?!.*(?:var\(--radius-|\$\{)|(?:\s*(?:0|50%))+;)/,
    "--radius-*",
  ],
  [/\bfont-size\s*:(?!\s*(?:var\(--text-|inherit|0;))/, "--text-*"],
];
const ONE_OFF_PAGES = /happy-(?:birthday|33rd)/;
const ALLOW_MARKER = "theme-static";

const DEFINED_COLOURS = new Set(
  readFileSync("src/app/globals.css", "utf8").match(/--color-[a-z0-9-]+(?=:)/g),
);

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (/\.(ts|tsx)$/.test(full)) yield full;
  }
}

const fileArgs = process.argv.slice(2).filter((f) => /\.(ts|tsx)$/.test(f));
const files = fileArgs.length ? fileArgs : [...walk("src")];

const violations = [];
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue; // file was deleted/renamed in the staged set
  }
  if (!(ONE_OFF_PAGES.test(file) || file.endsWith("Field/Field.tsx"))) {
    for (const { 0: match, 1: styles, index } of text.matchAll(FIELD)) {
      if (!OWN_BORDER.test(styles)) continue;
      violations.push({
        file,
        line: text.slice(0, index).split("\n").length,
        text: match.split("\n")[0],
        problem:
          "use TextInput, TextArea or NativeSelect from components/Field",
      });
    }
  }
  const named = ONE_OFF_PAGES.test(file) ? [] : [...NAMED];
  if (STEPPED.test(file)) named.push(...STEPS);
  text.split("\n").forEach((line, i) => {
    if (line.includes(ALLOW_MARKER)) return;
    const flag = (problem) =>
      violations.push({ file, line: i + 1, text: line.trim(), problem });

    for (const [, token] of line.matchAll(COLOUR_TOKEN)) {
      if (!DEFINED_COLOURS.has(token)) {
        flag(`${token} isn't defined in globals.css`);
      }
    }
    if (WHITE_BACKGROUND.test(line) && !ONE_OFF_PAGES.test(file)) {
      flag("white background ignores colour themes: use var(--surface)");
    }
    if (OTHER_FONT.test(line) && !ONE_OFF_PAGES.test(file)) {
      flag("font set by name: inherit the page's, or use a --font-* variable");
    }
    for (const [pattern, name] of named) {
      if (pattern.test(line)) flag(`this has a name: use ${name}`);
    }
    if (
      !line.includes("light-dark") &&
      DECLARATION.test(line) &&
      EXTREME_GREY.test(line)
    ) {
      flag(
        "extreme-end grey in border/background: wrap it in" +
          " light-dark(<light>, <dark>), or use a mid grey (400–600)",
      );
    }
  });
}

if (violations.length > 0) {
  console.error("\n✖ theme-tokens\n");
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line}\n    ${v.text}\n    → ${v.problem}`);
  }
  console.error(
    `\n${violations.length} issue(s). Add /* theme-static */ to a line if its` +
      ` single-theme value is genuinely intended.\n`,
  );
  process.exit(1);
}

console.log(`✓ theme-tokens: ${files.length} file(s) clean`);
