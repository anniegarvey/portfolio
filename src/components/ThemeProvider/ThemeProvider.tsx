"use client";

import { useEffect, useState } from "react";
import {
  type ColourTheme,
  colourThemeCss,
  DEFAULT_COLOUR_THEME,
  parseColourTheme,
} from "./colourTheme";
import { ThemeContext, type ThemeSetting } from "./context";

const COLOUR_THEME_KEY = "colour-theme";
/** The finished CSS, which the script in layout.tsx applies before paint. */
const COLOUR_THEME_CSS_KEY = "colour-theme-css";
const STYLE_ID = "colour-theme";

function applyColourTheme(colourTheme: ColourTheme) {
  const css = colourThemeCss(colourTheme);
  let style = document.getElementById(STYLE_ID);
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.append(style);
  }
  style.textContent = css;
  if (css) {
    localStorage.setItem(COLOUR_THEME_KEY, JSON.stringify(colourTheme));
    localStorage.setItem(COLOUR_THEME_CSS_KEY, css);
  } else {
    localStorage.removeItem(COLOUR_THEME_KEY);
    localStorage.removeItem(COLOUR_THEME_CSS_KEY);
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeSetting>("system");
  const [colourTheme, setColourThemeState] = useState(DEFAULT_COLOUR_THEME);

  useEffect(() => {
    const stored = localStorage.getItem("theme") as ThemeSetting | null;
    if (stored === "light" || stored === "dark") {
      setThemeState(stored);
    }
    const savedColours = localStorage.getItem(COLOUR_THEME_KEY);
    if (savedColours) {
      const saved = parseColourTheme(savedColours);
      setColourThemeState(saved);
      // Refreshes CSS saved by an earlier version of the presets.
      applyColourTheme(saved);
    }
  }, []);

  const setTheme = (newTheme: ThemeSetting) => {
    setThemeState(newTheme);
    if (newTheme === "system") {
      localStorage.removeItem("theme");
      document.documentElement.removeAttribute("data-theme");
    } else {
      localStorage.setItem("theme", newTheme);
      document.documentElement.setAttribute("data-theme", newTheme);
    }
  };

  const setColourTheme = (newColourTheme: ColourTheme) => {
    setColourThemeState(newColourTheme);
    applyColourTheme(newColourTheme);
  };

  return (
    <ThemeContext.Provider
      value={{ theme, setTheme, colourTheme, setColourTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
