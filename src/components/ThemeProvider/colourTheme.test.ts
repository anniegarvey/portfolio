import { describe, expect, it } from "vitest";
import {
  type ColourTheme,
  colourThemeCss,
  colourVariables,
  DEFAULT_COLOUR_THEME,
  PRESETS,
  type PresetId,
  parseColourTheme,
} from "./colourTheme";

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const AA = 4.5;

/** Text and background pairs the planner and the shared parts use. */
const PAIRS = {
  light: [
    ["--color-grey-900", "--color-grey-100"],
    ["--color-grey-600", "--color-grey-100"],
    ["--color-grey-600", "--surface"],
    ["--color-primary-600", "--color-grey-100"],
    ["--color-primary-700", "--color-primary-50"],
  ],
  dark: [
    ["--color-grey-50", "--color-grey-900"],
    ["--color-grey-400", "--color-grey-900"],
    ["--color-primary-400", "--color-grey-900"],
    ["--color-primary-300", "--color-grey-800"],
  ],
} as const;

function expectReadable(theme: ColourTheme) {
  for (const mode of ["light", "dark"] as const) {
    const v = colourVariables(theme, mode);
    for (const [text, background] of PAIRS[mode]) {
      expect(
        contrast(v[text], v[background]),
        `${mode}: ${text} on ${background}`,
      ).toBeGreaterThanOrEqual(AA);
    }
    // White button labels
    expect(
      contrast("#ffffff", v["--color-primary-600"]),
    ).toBeGreaterThanOrEqual(AA);
  }
}

describe("colourVariables", () => {
  it.each(
    Object.keys(PRESETS) as PresetId[],
  )("keeps text readable in the %s preset", (preset) => {
    expectReadable({ preset });
  });

  it.each([
    "#ffff00",
    "#00ff00",
    "#0000ff",
    "#ff0000",
    "#ffffff",
    "#000000",
  ])("keeps text readable whatever colour is picked: %s", (colour) => {
    expectReadable({ preset: "violet", main: colour, tint: colour });
  });

  it("gives Clear stronger contrast than Violet, on pure white and black", () => {
    const clear = colourVariables({ preset: "clear" }, "light");
    const violet = colourVariables({ preset: "violet" }, "light");
    expect(clear["--color-grey-100"]).toBe("#ffffff");
    expect(
      colourVariables({ preset: "clear" }, "dark")["--color-grey-900"],
    ).toBe("#000000");
    expect(contrast(clear["--color-grey-600"], "#ffffff")).toBeGreaterThan(
      contrast(violet["--color-grey-600"], "#ffffff") + 3,
    );
  });

  it("shows a picked background tint in Clear", () => {
    const v = colourVariables({ preset: "clear", tint: "#ffe0a0" }, "light");
    expect(v["--color-grey-100"]).not.toBe("#ffffff");
  });

  it("tints cards only in presets with a tinted background", () => {
    expect(colourVariables({ preset: "cocoa" }, "light")["--surface"]).not.toBe(
      "#ffffff",
    );
    expect(colourVariables({ preset: "hush" }, "light")["--surface"]).toBe(
      "#ffffff",
    );
  });

  it("changes only the main colour when only that was picked", () => {
    const plain = colourVariables({ preset: "sea" }, "light");
    const mine = colourVariables({ preset: "sea", main: "#e0a030" }, "light");
    expect(mine["--color-primary-600"]).not.toBe(plain["--color-primary-600"]);
    expect(mine["--color-grey-200"]).toBe(plain["--color-grey-200"]);
  });
});

describe("colourThemeCss", () => {
  it("is empty for the site's own colours", () => {
    expect(colourThemeCss(DEFAULT_COLOUR_THEME)).toBe("");
  });

  it("sets each variable once when light and dark agree", () => {
    const css = colourThemeCss({ preset: "sea" });
    expect(css).toMatch(/^html:root\{--color-primary-50:#[0-9a-f]{6};/);
    expect(css).not.toContain("light-dark");
  });

  it("sets separate light and dark colours for Clear", () => {
    expect(colourThemeCss({ preset: "clear" })).toMatch(
      /--color-grey-900:light-dark\(#[0-9a-f]{6},#000000\)/,
    );
  });
});

describe("parseColourTheme", () => {
  it("reads back a saved theme", () => {
    const theme = { preset: "moss", main: "#123456", tint: "#fedcba" };
    expect(parseColourTheme(JSON.stringify(theme))).toEqual(theme);
  });

  it.each([
    null,
    "not json",
    "null",
    "{}",
    '{"preset":"toString"}',
  ])("falls back to the site's own colours for %s", (saved) => {
    expect(parseColourTheme(saved)).toEqual(DEFAULT_COLOUR_THEME);
  });

  it("drops colours that aren't #rrggbb", () => {
    expect(
      parseColourTheme('{"preset":"moss","main":"red}body{","tint":7}'),
    ).toEqual({ preset: "moss" });
  });
});
