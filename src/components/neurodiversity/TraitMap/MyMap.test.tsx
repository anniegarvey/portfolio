import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MY_MAP_KEY,
  parseMyMap,
  type ScorableTrait,
  type TraitAnswer,
} from "@/lib/neurodiversity/traitMap/myMap";
import { MyMap } from "./MyMap";

const trait = (over: Partial<ScorableTrait> & { name: string }) => ({
  id: over.name.toLowerCase(),
  subtitle: "Something people do",
  status: "reviewed" as const,
  scale: { version: 2, low: "Rarely", mid: "Often", high: "Always" },
  ...over,
});

const GROUPS = [
  {
    id: "sensory",
    name: "Sensory",
    traits: [trait({ name: "Humming" }), trait({ name: "Tapping" })],
  },
  {
    id: "thinking",
    name: "Thinking",
    traits: [trait({ name: "Patterns", status: "draft" })],
  },
];

const store = (answers: Record<string, TraitAnswer>) =>
  localStorage.setItem(MY_MAP_KEY, JSON.stringify({ format: 1, answers }));
const answers = () =>
  parseMyMap(localStorage.getItem(MY_MAP_KEY) ?? "")?.answers;
const question = (name: string) => screen.getByRole("group", { name });

function setup() {
  render(<MyMap groups={GROUPS} />);
  return userEvent.setup();
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("scoring", () => {
  it("saves a score with the scale version it answered", async () => {
    const user = setup();
    expect(screen.getByText("0 of 2 done")).toBeVisible();
    await user.click(
      within(question("Humming")).getByRole("radio", { name: "4 Always" }),
    );
    expect(answers()).toEqual({ humming: { answer: 4, scaleVersion: 2 } });
    expect(screen.getByText("1 of 2 done")).toBeVisible();
  });

  it("shows what was saved before", () => {
    store({ tapping: { answer: "not-sure", scaleVersion: 2 } });
    setup();
    expect(
      within(question("Tapping")).getByRole("radio", { name: "Not sure" }),
    ).toBeChecked();
  });

  it("asks how a trait affects you without changing its score", async () => {
    store({ humming: { answer: 3, scaleVersion: 2 } });
    const user = setup();
    const effect = screen.getByRole("combobox", { name: /affect you/ });
    await user.selectOptions(effect, "Mostly helps");
    expect(answers()?.humming).toEqual({
      answer: 3,
      scaleVersion: 2,
      effect: "helps",
    });
    await user.click(
      within(question("Humming")).getByRole("radio", { name: "0 Rarely" }),
    );
    expect(answers()?.humming).toMatchObject({ answer: 0, effect: "helps" });

    await user.selectOptions(effect, "No answer");
    expect(answers()?.humming).toEqual({ answer: 0, scaleVersion: 2 });
  });

  it("skips both questions at once", async () => {
    store({ humming: { answer: 3, scaleVersion: 2, effect: "hard" } });
    const user = setup();
    await user.click(
      within(question("Humming")).getByRole("radio", { name: "Skip" }),
    );
    expect(answers()?.humming).toEqual({ answer: "skip", scaleVersion: 2 });
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("asks whether an answer to an older scale still fits", async () => {
    store({ humming: { answer: 3, scaleVersion: 1, effect: "both" } });
    const user = setup();
    await user.click(screen.getByRole("button", { name: "It still fits" }));
    expect(answers()?.humming).toEqual({
      answer: 3,
      scaleVersion: 2,
      effect: "both",
    });
    expect(screen.queryByText(/have changed since/)).toBeNull();
    expect(
      within(question("Humming")).getByRole("radio", { checked: true }),
    ).toHaveFocus();
  });

  it("hides drafts until asked", async () => {
    const user = setup();
    expect(screen.queryByRole("group", { name: /Patterns/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Show drafts" }));
    expect(screen.getByRole("group", { name: /Patterns/ })).toBeVisible();
  });

  it("says so when an answer can't be saved", async () => {
    const user = setup();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await user.click(
      within(question("Humming")).getByRole("radio", { name: "Skip" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent("couldn’t be saved");
  });
});

it("leaves a map it can't read alone", () => {
  localStorage.setItem(MY_MAP_KEY, "{ not json");
  setup();
  expect(screen.getByRole("alert")).toHaveTextContent("can’t be read");
  expect(screen.queryByRole("radio")).toBeNull();
  expect(localStorage.getItem(MY_MAP_KEY)).toBe("{ not json");
});
