"use client";

import * as Popover from "@radix-ui/react-popover";
import { Monitor, Moon, Sun } from "lucide-react";
import { styled } from "next-yak";
import { useId, useState } from "react";
import { Button } from "@/components/Button";
import {
  colourVariables,
  PRESETS,
  type PresetId,
  type ThemeSetting,
  useTheme,
} from "@/components/ThemeProvider";
import { NavIconButton } from "./NavIconButton";

const THEMES: Record<ThemeSetting, { icon: React.ReactNode; label: string }> = {
  system: { icon: <Monitor aria-hidden="true" size={20} />, label: "System" },
  light: { icon: <Sun aria-hidden="true" size={20} />, label: "Light" },
  dark: { icon: <Moon aria-hidden="true" size={20} />, label: "Dark" },
};

const LABEL = "Theme and colours";

export function ThemeMenu() {
  const { theme } = useTheme();
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <NavIconButton aria-label={LABEL} title={LABEL} type="button">
          {THEMES[theme].icon}
        </NavIconButton>
      </Popover.Trigger>
      {/* No portal: in the phone menu, the panel has to stay inside the dialog. */}
      <Panel align="end" aria-label={LABEL} collisionPadding={8} sideOffset={8}>
        <ThemePanel />
      </Panel>
    </Popover.Root>
  );
}

function presetSwatches() {
  return (Object.keys(PRESETS) as PresetId[]).map((id) => {
    const light = colourVariables({ preset: id }, "light");
    const dark = colourVariables({ preset: id }, "dark");
    return {
      id,
      background: `light-dark(${light["--color-grey-100"]}, ${dark["--color-grey-900"]})`,
      main: `light-dark(${light["--color-primary-600"]}, ${dark["--color-primary-400"]})`,
    };
  });
}

function ThemePanel() {
  const { theme, setTheme, colourTheme, setColourTheme } = useTheme();
  const [swatches] = useState(presetSwatches);
  const id = useId();
  const current = colourVariables(colourTheme, "light");
  const preset = PRESETS[colourTheme.preset];

  return (
    <>
      <Group>
        <Legend>Theme</Legend>
        <Modes>
          {(Object.keys(THEMES) as ThemeSetting[]).map((value) => (
            <Option key={value}>
              <input
                checked={theme === value}
                name={`${id}-theme`}
                onChange={() => setTheme(value)}
                type="radio"
              />
              {THEMES[value].label}
            </Option>
          ))}
        </Modes>
      </Group>

      <Group>
        <Legend>Colours</Legend>
        <Presets>
          {swatches.map((swatch) => (
            <Option key={swatch.id}>
              <input
                checked={colourTheme.preset === swatch.id}
                name={`${id}-preset`}
                onChange={() => setColourTheme({ preset: swatch.id })}
                type="radio"
              />
              <Swatch
                aria-hidden="true"
                style={{ background: swatch.background }}
              >
                <Dot style={{ background: swatch.main }} />
              </Swatch>
              {PRESETS[swatch.id].name}
            </Option>
          ))}
        </Presets>
        <Hint>{preset.description}.</Hint>
      </Group>

      <Group>
        <Legend>Make it yours</Legend>
        <Picker>
          <input
            onChange={(e) =>
              setColourTheme({ ...colourTheme, main: e.target.value })
            }
            type="color"
            value={colourTheme.main ?? current["--color-primary-600"]}
          />
          Main colour
        </Picker>
        <Picker>
          <input
            onChange={(e) =>
              setColourTheme({ ...colourTheme, tint: e.target.value })
            }
            type="color"
            value={colourTheme.tint ?? current["--color-grey-200"]}
          />
          Background tint
        </Picker>
        <Hint>Brightness is set for you, so text stays easy to read.</Hint>
        {(colourTheme.main || colourTheme.tint) && (
          <Button
            intent="secondary"
            onClick={() => setColourTheme({ preset: colourTheme.preset })}
            size="sm"
            variant="outline"
          >
            Back to {preset.name}
          </Button>
        )}
      </Group>
    </>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Panel = styled(Popover.Content)`
  z-index: 20;
  width: min(20rem, calc(100vw - 16px));
  max-height: var(--radix-popover-content-available-height);
  overflow-y: auto;
  overscroll-behavior: contain;
  display: grid;
  gap: 1rem;
  padding: 1rem;
  border-radius: 12px;
  font-size: 0.95rem;
  line-height: 1.4;
  color: light-dark(var(--color-grey-900), var(--color-grey-50));
  background: light-dark(var(--color-grey-50), var(--color-grey-950));
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-700));
  box-shadow: var(--elevation-md);
`;

const Group = styled.fieldset`
  border: 0;
  min-width: 0;
`;

const Legend = styled.legend`
  font-weight: 600;
  margin-bottom: 0.4rem;
`;

const Modes = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.4rem;

  & > label {
    justify-content: center;
  }
`;

const Presets = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.4rem;
`;

const Option = styled.label`
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 44px;
  padding: 0.25rem 0.6rem;
  border-radius: 8px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
  cursor: pointer;

  & > input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }

  &:has(input:checked) {
    font-weight: 600;
    border-color: light-dark(var(--color-primary-600), var(--color-primary-400));
    box-shadow: inset 0 0 0 1px
      light-dark(var(--color-primary-600), var(--color-primary-400));
  }

  &:has(input:focus-visible) {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 2px;
  }
`;

const Swatch = styled.span`
  flex: none;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
`;

const Dot = styled.span`
  width: 14px;
  height: 14px;
  border-radius: 50%;
`;

const Hint = styled.p`
  margin-top: 0.4rem;
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));

  & + button {
    margin-top: 0.6rem;
  }
`;

const Picker = styled.label`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  cursor: pointer;

  & + & {
    margin-top: 0.4rem;
  }

  & > input {
    width: 52px;
    height: 44px;
    padding: 3px;
    border-radius: 8px;
    border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
    background: none;
    cursor: pointer;
  }

  & > input:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 2px;
  }
`;
