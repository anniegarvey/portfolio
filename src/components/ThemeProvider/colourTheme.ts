/**
 * Colour themes: a main colour and a background tint, turned into the site's
 * primary and grey ramps.
 *
 * Every step keeps the brightness (relative luminance) it has in Violet, the
 * site's own colours, so changing the colour never changes how well text
 * stands out.
 */

export type PresetId =
  | "violet"
  | "sea"
  | "moss"
  | "heather"
  | "cocoa"
  | "hush"
  | "clear";

export interface ColourTheme {
  preset: PresetId;
  /** The person's own main colour, as #rrggbb. Its brightness is ignored. */
  main?: string;
  /** The person's own background tint, as #rrggbb. Its brightness is ignored. */
  tint?: string;
}

interface Preset {
  name: string;
  description: string;
  /** Main colour: its hue, and its strength against Violet's. */
  hue: number;
  strength: number;
  /** Backgrounds and greys: their hue, and how much colour they hold. */
  tintHue: number;
  tintChroma: number;
  highContrast?: boolean;
}

export const PRESETS: Record<PresetId, Preset> = {
  violet: {
    name: "Violet",
    description: "The site's own colours",
    hue: 293,
    strength: 1,
    tintHue: 286,
    tintChroma: 0.005,
  },
  sea: {
    name: "Sea glass",
    description: "Cool blue-green on misty greys",
    hue: 215,
    strength: 0.6,
    tintHue: 220,
    tintChroma: 0.016,
  },
  moss: {
    name: "Moss",
    description: "Soft greens",
    hue: 140,
    strength: 0.55,
    tintHue: 130,
    tintChroma: 0.016,
  },
  heather: {
    name: "Heather",
    description: "Dusky pink on warm greys",
    hue: 345,
    strength: 0.65,
    tintHue: 345,
    tintChroma: 0.014,
  },
  cocoa: {
    name: "Cocoa",
    description: "Brown on cream, for less glare",
    hue: 55,
    strength: 0.4,
    tintHue: 75,
    tintChroma: 0.026,
  },
  hush: {
    name: "Hush",
    description: "Nearly no colour, for overloaded days",
    hue: 255,
    strength: 0.14,
    tintHue: 255,
    tintChroma: 0.006,
  },
  clear: {
    name: "Clear",
    description: "Strongest contrast",
    hue: 293,
    strength: 1,
    tintHue: 286,
    tintChroma: 0.002,
    highContrast: true,
  },
};

export const DEFAULT_COLOUR_THEME: ColourTheme = { preset: "violet" };

/** The strongest a picked colour can be, so no pick floods the page. */
const MAX_STRENGTH = 1.1;
const MAX_TINT_CHROMA = 0.035;
/** The chroma of a picked main colour that counts as Violet's strength. */
const FULL_STRENGTH_CHROMA = 0.25;

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

/** Violet's ramps from globals.css, as [lightness, chroma] and lightness. */
const PRIMARY_RAMP = [
  [0.969, 0.016],
  [0.943, 0.029],
  [0.894, 0.057],
  [0.811, 0.111],
  [0.702, 0.183],
  [0.606, 0.25],
  [0.541, 0.281],
  [0.491, 0.27],
  [0.432, 0.232],
  [0.38, 0.189],
  [0.283, 0.141],
] as const;
const GREY_RAMP = [
  0.985, 0.967, 0.92, 0.871, 0.705, 0.552, 0.442, 0.37, 0.274, 0.21, 0.141,
];

/**
 * High contrast gives each shade the brightness of a shade further along,
 * listed here by position in SHADES.
 */
const HIGH_CONTRAST_STEPS = {
  light: {
    primary: [0, 1, 3, 4, 5, 7, 8, 9, 10, 10, 10],
    grey: [0, 0, 3, 5, 5, 7, 8, 9, 10, 10, 10],
  },
  dark: {
    primary: [0, 0, 0, 1, 2, 4, 6, 7, 9, 10, 10],
    grey: [0, 0, 0, 0, 1, 3, 4, 6, 9, 10, 10],
  },
};

type Rgb = [number, number, number];

const toLinear = (c: number) =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const fromLinear = (c: number) =>
  c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;

/** OKLCH to linear sRGB. Values outside 0 to 1 can't be shown on screen. */
function oklchToRgb(l: number, c: number, h: number): Rgb {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ];
}

/** The nearest colour a screen can show, found by lowering the chroma. */
function displayable(l: number, c: number, h: number): Rgb {
  let chroma = c;
  let rgb = oklchToRgb(l, chroma, h);
  while (chroma > 0.001 && rgb.some((v) => v < -0.0005 || v > 1.0005)) {
    chroma *= 0.95;
    rgb = oklchToRgb(l, chroma, h);
  }
  return rgb.map((v) => Math.min(1, Math.max(0, v))) as Rgb;
}

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

const toHex = (rgb: Rgb) =>
  `#${rgb
    .map((v) =>
      Math.round(fromLinear(v) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

/** The colour with this chroma and hue whose luminance is `target`. */
function withLuminance(target: number, c: number, h: number): string {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 20; i++) {
    const middle = (low + high) / 2;
    if (luminance(displayable(middle, c, h)) < target) low = middle;
    else high = middle;
  }
  return toHex(displayable((low + high) / 2, c, h));
}

function chromaAndHue(hex: string): { chroma: number; hue: number } {
  const [r, g, b] = [1, 3, 5].map((i) =>
    toLinear(Number.parseInt(hex.slice(i, i + 2), 16) / 255),
  );
  const x = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const y = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const z = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z;
  const bb = 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z;
  return {
    chroma: Math.hypot(a, bb),
    hue: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360,
  };
}

const PRIMARY_LUMINANCE = PRIMARY_RAMP.map(([l, c]) =>
  luminance(displayable(l, c, 293)),
);
const GREY_LUMINANCE = GREY_RAMP.map((l) =>
  luminance(displayable(l, 0.004, 286)),
);
const SURFACE_LIGHTNESS = 0.975;
/** Below this much tint, cards stay pure white. */
const TINTED_SURFACE_FROM = 0.008;

/** Pale and very dark greys hold a little less tint than the ones between. */
const greyChroma = (tint: number, step: number) =>
  tint * (step < 3 ? 0.8 : step > 7 ? 0.7 : 1.1);

/** A preset's recipe, with the person's own colours in place of its own. */
function recipe({ preset, main, tint }: ColourTheme): Preset {
  const base = { ...PRESETS[preset] };
  if (main) {
    const { chroma, hue } = chromaAndHue(main);
    base.hue = hue;
    base.strength = Math.min(MAX_STRENGTH, chroma / FULL_STRENGTH_CHROMA);
  }
  if (tint) {
    const { chroma, hue } = chromaAndHue(tint);
    base.tintHue = hue;
    base.tintChroma = Math.min(MAX_TINT_CHROMA, chroma);
  }
  return base;
}

/** The CSS variables a colour theme sets, for the light or the dark theme. */
export function colourVariables(
  theme: ColourTheme,
  mode: "light" | "dark",
): Record<string, string> {
  const { hue, strength, tintHue, tintChroma, highContrast } = recipe(theme);
  const steps = highContrast ? HIGH_CONTRAST_STEPS[mode] : undefined;
  const variables: Record<string, string> = {};

  SHADES.forEach((shade, i) => {
    const primaryStep = steps?.primary[i] ?? i;
    variables[`--color-primary-${shade}`] = withLuminance(
      PRIMARY_LUMINANCE[primaryStep],
      PRIMARY_RAMP[primaryStep][1] * strength,
      hue,
    );
    variables[`--color-grey-${shade}`] = withLuminance(
      GREY_LUMINANCE[steps?.grey[i] ?? i],
      greyChroma(tintChroma, i),
      tintHue,
    );
  });

  variables["--accent-hue"] = hue.toFixed(1);
  variables["--accent-strength"] = strength.toFixed(3);
  variables["--shade-hue"] = hue.toFixed(1);
  variables["--surface"] =
    tintChroma > TINTED_SURFACE_FROM
      ? withLuminance(SURFACE_LIGHTNESS, tintChroma * 0.35, tintHue)
      : "#ffffff";

  // High contrast sits on pure white or black, unless a tint was picked.
  if (highContrast && !theme.tint) {
    if (mode === "light") {
      variables["--color-grey-50"] = "#ffffff";
      variables["--color-grey-100"] = "#ffffff";
    } else {
      variables["--color-grey-900"] = "#000000";
    }
  }
  return variables;
}

/** The style rule for a colour theme, or "" for the site's own colours. */
export function colourThemeCss(theme: ColourTheme): string {
  if (theme.preset === "violet" && !theme.main && !theme.tint) return "";
  const light = colourVariables(theme, "light");
  const dark = colourVariables(theme, "dark");
  const rules = Object.entries(light).map(([name, value]) =>
    value === dark[name]
      ? `${name}:${value}`
      : `${name}:light-dark(${value},${dark[name]})`,
  );
  // html:root outranks the :root block in globals.css, whichever loads last.
  return `html:root{${rules.join(";")}}`;
}

const isHex = (value: unknown): value is string =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

/** Reads a saved colour theme, falling back to the site's own colours. */
export function parseColourTheme(saved: string | null): ColourTheme {
  if (!saved) return DEFAULT_COLOUR_THEME;
  try {
    const { preset, main, tint } = JSON.parse(saved) ?? {};
    if (!Object.hasOwn(PRESETS, preset)) return DEFAULT_COLOUR_THEME;
    return {
      preset,
      ...(isHex(main) && { main }),
      ...(isHex(tint) && { tint }),
    };
  } catch {
    return DEFAULT_COLOUR_THEME;
  }
}
