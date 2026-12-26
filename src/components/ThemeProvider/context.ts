import { createContext } from "react";
import { type ColourTheme, DEFAULT_COLOUR_THEME } from "./colourTheme";

export type ThemeSetting = "system" | "light" | "dark";

export interface ThemeContextValue {
  theme: ThemeSetting;
  setTheme: (theme: ThemeSetting) => void;
  colourTheme: ColourTheme;
  setColourTheme: (colourTheme: ColourTheme) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  // v8 ignore next - unreachable default; always used within ThemeProvider
  setTheme: () => {},
  colourTheme: DEFAULT_COLOUR_THEME,
  // v8 ignore next - unreachable default; always used within ThemeProvider
  setColourTheme: () => {},
});
