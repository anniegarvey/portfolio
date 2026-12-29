import { render, screen, waitFor, within } from "@testing-library/react";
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

/** jsdom files have no text() */
function mapFile(map: object | string) {
  const text = typeof map === "string" ? map : JSON.stringify(map);
  const file = new File([text], "map.json", { type: "application/json" });
  return Object.assign(file, { text: async () => text });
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

describe("the map's file", () => {
  it("has nothing to export or delete at first", () => {
    setup();
    expect(screen.getByRole("button", { name: "Export" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled();
  });

  it("exports the saved map", async () => {
    store({ humming: { answer: 1, scaleVersion: 2 } });
    const createObjectURL = vi.fn((_file: Blob) => "blob:map");
    vi.stubGlobal(
      "URL",
      Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }),
    );
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue();
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Export" }));
    expect(screen.getByText("Exported your map.")).toBeVisible();
    expect(createObjectURL).toHaveBeenCalledOnce();
  });

  it("imports straight away when there's no map yet", async () => {
    const user = setup();
    const humming = { answer: 2, scaleVersion: 2 };
    await user.upload(
      screen.getByLabelText("Trait map file"),
      mapFile({ format: 1, answers: { humming } }),
    );
    expect(await screen.findByText("Imported 1 answer.")).toBeVisible();
    expect(answers()).toEqual({ humming });
  });

  it("asks before replacing a map", async () => {
    const humming = { answer: 1, scaleVersion: 2 } as const;
    store({ humming });
    const user = setup();
    const file = mapFile({ format: 1, answers: {} });
    const input = screen.getByLabelText("Trait map file");

    await user.upload(input, file);
    await user.click(
      await screen.findByRole("button", { name: "Keep the current one" }),
    );
    expect(answers()).toEqual({ humming });

    await user.upload(input, file);
    await user.click(
      await screen.findByRole("button", { name: "Replace my map" }),
    );
    expect(answers()).toEqual({});
    expect(screen.getByText("Imported 0 answers.")).toBeVisible();
  });

  it("refuses a file that isn't a map", async () => {
    store({ humming: { answer: 1, scaleVersion: 2 } });
    const user = setup();
    await user.upload(
      screen.getByLabelText("Trait map file"),
      mapFile("not a map"),
    );
    expect(await screen.findByText(/isn’t a trait map/)).toBeVisible();
    expect(answers()).toHaveProperty("humming");
  });

  it("deletes everything once confirmed", async () => {
    store({ humming: { answer: 1, scaleVersion: 2 } });
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Keep it" }));
    expect(answers()).toHaveProperty("humming");

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Delete my map" }));
    expect(localStorage.getItem(MY_MAP_KEY)).toBeNull();
    expect(screen.getByText("Deleted your map.")).toBeVisible();
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: /delete your map$/ }),
      ).toHaveFocus(),
    );
  });

  it("leaves a map it can't read alone, until it's deleted", async () => {
    localStorage.setItem(MY_MAP_KEY, "{ not json");
    const user = setup();
    expect(screen.getByRole("alert")).toHaveTextContent("can’t be read");
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByRole("button", { name: "Export" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Delete my map" }));
    expect(question("Humming")).toBeInTheDocument();
  });
});
