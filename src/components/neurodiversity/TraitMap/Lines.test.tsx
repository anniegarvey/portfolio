import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MY_MAP_KEY,
  type ScorableTrait,
  type TraitAnswer,
} from "@/lib/neurodiversity/traitMap/myMap";
import { Lines } from "./Lines";

const trait = (
  name: string,
  status: ScorableTrait["status"] = "reviewed",
): ScorableTrait => ({
  id: name.toLowerCase(),
  name,
  subtitle: "Something people do",
  status,
  scale: { version: 1, low: "Rarely", mid: "Often", high: "Always" },
});

const GROUPS = [
  {
    id: "sensory",
    name: "Sensory",
    traits: [trait("Humming"), trait("Rocking"), trait("Tapping")],
  },
  {
    id: "thinking",
    name: "Thinking",
    traits: [trait("Counting", "draft"), trait("Patterns")],
  },
];

function setup(answers: Record<string, Omit<TraitAnswer, "scaleVersion">>) {
  const saved = Object.entries(answers).map(([id, answer]) => [
    id,
    { ...answer, scaleVersion: 1 },
  ]);
  localStorage.setItem(
    MY_MAP_KEY,
    JSON.stringify({ format: 1, answers: Object.fromEntries(saved) }),
  );
  render(<Lines groups={GROUPS} />);
  return userEvent.setup();
}

/** Each line in a domain, in order. */
const lines = (domain: string) =>
  within(screen.getByRole("region", { name: domain }))
    .getAllByRole("listitem")
    .map((row) => [
      within(row).getByRole("link").textContent,
      within(row).getByRole("img").getAttribute("aria-label"),
    ]);

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("Lines", () => {
  it("puts the highest scores first in each domain", () => {
    setup({
      humming: { answer: 0 },
      rocking: { answer: 2, effect: "helps" },
      tapping: { answer: 4, effect: "both" },
      patterns: { answer: 3, effect: "neither" },
    });
    expect(lines("Sensory")).toEqual([
      ["Tapping", "4 out of 4. Both helps and gets in the way."],
      ["Rocking", "2 out of 4. Mostly helps."],
      ["Humming", "0 out of 4."],
    ]);
    expect(lines("Thinking")).toEqual([["Patterns", "3 out of 4. Neither."]]);
    expect(screen.queryByText(/answered yet/)).toBeNull();
  });

  it("draws a longer, thicker line for a higher score", () => {
    setup({ humming: { answer: 1 }, tapping: { answer: 4 } });
    const paths = screen
      .getAllByRole("img")
      .map((line) => line.querySelector("path")?.getAttribute("d"));
    expect(paths).toEqual([
      "M10 9L186 3.4000000000000004v13.2L10 11z",
      "M10 9L54 7.6v4.8L10 11z",
    ]);
  });

  it("lists what has no score without drawing it", () => {
    setup({
      humming: { answer: "not-sure" },
      rocking: { answer: "skip" },
      tapping: { answer: 1 },
    });
    expect(lines("Sensory")).toHaveLength(1);
    expect(screen.queryByRole("region", { name: "Thinking" })).toBeNull();
    expect(screen.getByText("Not sure: Humming.")).toBeVisible();
    expect(screen.getByText("1 trait isn’t answered yet.")).toBeVisible();
  });

  it("prints", async () => {
    const print = vi.fn();
    vi.stubGlobal("print", print);
    const user = setup({ humming: { answer: 1 } });
    await user.click(screen.getByRole("button", { name: "Print" }));
    expect(print).toHaveBeenCalledOnce();
  });

  it("hides drafts until asked", async () => {
    const user = setup({ counting: { answer: 4 }, patterns: { answer: 1 } });
    expect(lines("Thinking")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Show drafts" }));
    expect(lines("Thinking").map(([name]) => name)).toEqual([
      "Counting",
      "Patterns",
    ]);
  });

  it("points to the list when nothing is scored", () => {
    setup({});
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("button", { name: "Print" })).toBeNull();
    expect(screen.getByText("4 traits aren’t answered yet.")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Change your answers" }),
    ).toHaveAttribute("href", "/neurodiversity/trait-map/my-map");
  });

  it("says when the saved map can't be read", () => {
    localStorage.setItem(MY_MAP_KEY, "{ not json");
    render(<Lines groups={GROUPS} />);
    expect(screen.getByText(/can’t be read/)).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Export or delete it" }),
    ).toBeVisible();
  });
});
