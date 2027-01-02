import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  decodeMyMap,
  MY_MAP_KEY,
  parseMyMap,
  type TraitAnswer,
} from "@/lib/neurodiversity/traitMap/myMap";
import { MapMenu } from "./MapMenu";

// Made-up traits, in place of the real ones
vi.mock("@/lib/neurodiversity/traitMap/shareOrder", () => ({
  SHARE_ORDER: ["tapping", "humming"],
}));

const HUMMING: TraitAnswer = { answer: 1, scaleVersion: 2 };

const store = (answers: Record<string, TraitAnswer>) =>
  localStorage.setItem(MY_MAP_KEY, JSON.stringify({ format: 1, answers }));
const answers = () =>
  parseMyMap(localStorage.getItem(MY_MAP_KEY) ?? "")?.answers;
const trigger = () => screen.getByRole("button", { name: "Save or share" });

function setup() {
  render(<MapMenu />);
  const user = userEvent.setup();
  const choose = async (name: string) => {
    await user.click(trigger());
    await user.click(screen.getByRole("menuitem", { name }));
  };
  return { user, choose };
}

/** jsdom files have no text() */
function mapFile(map: object | string) {
  const text = typeof map === "string" ? map : JSON.stringify(map);
  const file = new File([text], "map.json", { type: "application/json" });
  return Object.assign(file, { text: async () => text });
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const disabled = () =>
  screen
    .getAllByRole("menuitem")
    .filter((item) => item.hasAttribute("data-disabled"))
    .map(({ textContent }) => textContent);

describe("MapMenu", () => {
  it("has nothing to share, export or delete at first", async () => {
    const { user } = setup();
    await user.click(trigger());
    expect(disabled()).toEqual([
      "Share as a link",
      "Export as a file",
      "Delete my map",
    ]);
  });

  it("prints", async () => {
    const print = vi.fn();
    vi.stubGlobal("print", print);
    const { choose } = setup();
    await choose("Print");
    await waitFor(() => expect(print).toHaveBeenCalledOnce());
  });

  it("copies a link that holds the answers", async () => {
    store({ humming: HUMMING });
    const { user, choose } = setup();
    await choose("Share as a link");
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(await screen.findByText("Link copied.")).toBeVisible();
    const link = await navigator.clipboard.readText();
    expect(screen.getByLabelText("Your link")).toHaveValue(link);
    const [page, data] = link.split("#map=");
    expect(page).toBe(`${window.location.origin}/neurodiversity/trait-map`);
    expect(decodeMyMap(data)?.answers).toEqual({ humming: HUMMING });

    await user.click(screen.getByRole("button", { name: "Close modal" }));
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("says when the browser won't copy", async () => {
    store({ humming: HUMMING });
    const { user, choose } = setup();
    await choose("Share as a link");
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error());
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(await screen.findByText(/blocked copying/)).toBeVisible();
  });

  it("exports the saved map, and says so for a while", async () => {
    store({ humming: HUMMING });
    const createObjectURL = vi.fn((_file: Blob) => "blob:map");
    vi.stubGlobal(
      "URL",
      Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }),
    );
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { choose } = setup();
    await choose("Export as a file");
    expect(screen.getByText("Exported the map.")).toBeVisible();
    expect(createObjectURL).toHaveBeenCalledOnce();
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByText("Exported the map.")).toBeNull();
  });

  it("opens the file picker", async () => {
    const click = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockReturnValue();
    const { choose } = setup();
    await choose("Import a file");
    expect(click).toHaveBeenCalledOnce();
  });

  it("imports straight away when there's no map yet", async () => {
    const { user } = setup();
    await user.upload(
      screen.getByLabelText("Trait map file"),
      mapFile({ format: 1, answers: { humming: HUMMING } }),
    );
    expect(await screen.findByText("Imported 1 answer.")).toBeVisible();
    expect(answers()).toEqual({ humming: HUMMING });
  });

  it("asks before replacing a map", async () => {
    store({ humming: HUMMING });
    const { user } = setup();
    const file = mapFile({ format: 1, answers: {} });
    const input = screen.getByLabelText("Trait map file");

    await user.upload(input, file);
    await user.click(
      await screen.findByRole("button", { name: "Keep the current one" }),
    );
    expect(answers()).toEqual({ humming: HUMMING });

    await user.upload(input, file);
    await user.click(
      await screen.findByRole("button", { name: "Replace my map" }),
    );
    expect(answers()).toEqual({});
    expect(screen.getByText("Imported 0 answers.")).toBeVisible();
  });

  it("refuses a file that isn't a map", async () => {
    store({ humming: HUMMING });
    const { user } = setup();
    await user.upload(
      screen.getByLabelText("Trait map file"),
      mapFile("not a map"),
    );
    expect(await screen.findByText(/isn’t a trait map/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "OK" }));
    expect(screen.queryByText(/isn’t a trait map/)).toBeNull();
    expect(answers()).toEqual({ humming: HUMMING });
  });

  it("says so when a change can't be saved", async () => {
    const { user } = setup();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await user.upload(
      screen.getByLabelText("Trait map file"),
      mapFile({ format: 1, answers: {} }),
    );
    expect(await screen.findByText(/couldn’t be saved/)).toBeVisible();
  });

  it("deletes everything once confirmed", async () => {
    store({ humming: HUMMING });
    const { user, choose } = setup();
    await choose("Delete my map");
    await user.click(screen.getByRole("button", { name: "Keep it" }));
    expect(answers()).toEqual({ humming: HUMMING });

    await choose("Delete my map");
    await user.click(screen.getByRole("button", { name: "Delete my map" }));
    expect(localStorage.getItem(MY_MAP_KEY)).toBeNull();
    expect(screen.getByText("Deleted your map.")).toBeVisible();
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("exports and deletes a map it can't read, but doesn't share it", async () => {
    localStorage.setItem(MY_MAP_KEY, "{ not json");
    const { user } = setup();
    await user.click(trigger());
    expect(disabled()).toEqual(["Share as a link"]);
  });

  it("can't change the visitor's own map from someone else's", async () => {
    store({});
    window.history.replaceState(null, "", "/#map=1AL");
    const { user } = setup();
    await user.click(trigger());
    expect(
      screen.getAllByRole("menuitem").map(({ textContent }) => textContent),
    ).toEqual(["Share as a link", "Print", "Export as a file"]);
    expect(disabled()).toEqual([]);
  });
});
