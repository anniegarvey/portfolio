import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TraitMap } from "@/lib/neurodiversity/traitMap/load";
import { MY_MAP_KEY, parseMyMap } from "@/lib/neurodiversity/traitMap/myMap";
import type { Trait } from "@/lib/neurodiversity/traitMap/schema";
import { TraitPage } from "./TraitPage";

const DRAFT: Trait = {
  id: "humming",
  name: "Humming",
  subtitle: "Making a tune without words",
  kind: "trait",
  names: [],
  domain: "sensory",
  neurotypes: [],
  examples: [],
  can_help: [],
  can_be_hard: [],
  strategies: [],
  status: "draft",
  description: "A low tune.\n\nOften unnoticed.",
};

const REVIEWED: Trait = {
  ...DRAFT,
  names: [
    { term: "droning", used_by: "community", sources: ["b"], note: "Rare" },
  ],
  neurotypes: [
    {
      id: "adhd",
      evidence: "diagnostic",
      criteria: ["A1", "A2"],
      sources: ["a"],
      note: "Findings are mixed",
    },
  ],
  scale: {
    version: 1,
    low: "Never",
    mid: "Often",
    high: "Always",
    sources: [],
  },
  examples: [
    {
      text: "At the bus stop",
      level: "mid",
      kind: "illustrative",
      neurotypes: [],
    },
    {
      text: "In a choir",
      kind: "lived-experience",
      neurotypes: [],
      source: "b",
    },
  ],
  can_help: [{ text: "Feeling calm", when: "it's quiet", sources: ["a"] }],
  strategies: [
    { text: "Humming quietly", caveat: "Not in a library", sources: ["b"] },
  ],
  status: "reviewed",
  last_reviewed: "2026-12-24",
};

const map = (trait: Trait): TraitMap => ({
  domains: [{ id: "sensory", name: "Sensory", seat: 0 }],
  neurotypes: [{ id: "adhd", name: "ADHD" }],
  sources: [
    { id: "a", citation: "Paper A", type: "peer-reviewed" },
    {
      id: "b",
      citation: "Book B",
      url: "https://example.com/b",
      type: "lived-experience",
    },
    { id: "c", citation: "Unused C", type: "peer-reviewed" },
  ],
  traits: [trait, { ...DRAFT, id: "whistling", name: "Whistling" }],
  connections: [
    { traits: ["whistling", "humming"], kind: "overlaps", sources: [] },
  ],
});

const show = (trait: Trait) =>
  render(<TraitPage map={map(trait)} trait={trait} />);
const headings = () =>
  screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);

describe("TraitPage", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("labels a draft, and leaves out sections with nothing in them", () => {
    show(DRAFT);
    expect(screen.getByText("This is a draft.")).toBeInTheDocument();
    expect(screen.getByText("Often unnoticed.")).toBeInTheDocument();
    expect(headings()).toEqual(["Related traits"]);
  });

  it("shows everything a reviewed trait has", () => {
    show(REVIEWED);
    expect(screen.queryByText("This is a draft.")).toBeNull();
    expect(
      screen.getByText("Last reviewed 24 December 2026"),
    ).toBeInTheDocument();
    expect(headings()).toEqual([
      "Linked with so far",
      "How much it can apply",
      "More examples",
      "How it can help",
      "How it can be hard",
      "Score it for yourself",
      "Strategies that can help",
      "Related traits",
      "Sources",
    ]);
    const page = screen.getByRole("main");
    expect(page).toHaveTextContent("droning (used in the community)");
    expect(page).toHaveTextContent("Rare");
    expect(page).toHaveTextContent("(A1, A2)");
    expect(page).toHaveTextContent("Findings are mixed");
    expect(page).toHaveTextContent("SomewhatOftenFor example: At the bus stop");
    expect(page).toHaveTextContent("When it's quiet");
    expect(page).toHaveTextContent("Nothing listed so far.");
    expect(page).toHaveTextContent("They aren’t health advice.");
    expect(page).toHaveTextContent("Not in a library");
    expect(page).toHaveTextContent("Prescription medication isn’t covered");
  });

  it("numbers the sources it cites, and links each claim to its source", () => {
    const { container } = show(REVIEWED);
    const listed = [...container.querySelectorAll("ol li")];
    expect(listed.map((li) => li.textContent)).toEqual(["Book B", "Paper A"]);
    expect(screen.getByRole("link", { name: "Book B" })).toHaveAttribute(
      "href",
      "https://example.com/b",
    );
    for (const [index, { id }] of listed.entries()) {
      const refs = screen.getAllByRole("link", { name: `Source ${index + 1}` });
      expect(refs.length).toBeGreaterThan(1);
      expect(refs[0]).toHaveAttribute("href", `#${id}`);
    }
  });

  it("goes to a source without losing the page's place in the history", async () => {
    show(REVIEWED);
    window.history.replaceState({ page: 1 }, "", "/");
    const [ref] = screen.getAllByRole("link", { name: "Source 1" });
    await userEvent.click(ref);
    expect(window.location.hash).toBe("#source-b");
    expect(window.history.state).toEqual({ page: 1 });

    // A new tab is left to the browser
    window.history.replaceState(null, "", "/");
    fireEvent.click(ref, { ctrlKey: true });
    expect(window.history.state).toBeNull();
  });

  it("scores the trait, in the same map as the constellation", async () => {
    show(REVIEWED);
    expect(
      screen.getByRole("link", { name: "Score this trait" }),
    ).toHaveAttribute("href", "#score");
    await userEvent.click(screen.getByRole("radio", { name: /^2/ }));
    const saved = parseMyMap(localStorage.getItem(MY_MAP_KEY) ?? "");
    expect(saved?.answers.humming).toMatchObject({ answer: 2 });
    expect(
      screen.getByRole("link", { name: "See it in the constellation" }),
    ).toHaveAttribute("href", "/neurodiversity/trait-map?trait=humming");
  });

  it("says when a score can't be saved", async () => {
    show(REVIEWED);
    vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await userEvent.click(screen.getByRole("radio", { name: /^2/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("couldn’t be saved");
  });

  it("doesn't score over a map it can't read", () => {
    localStorage.setItem(MY_MAP_KEY, "{ not json");
    show(REVIEWED);
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText(/saved map can’t be read/)).toBeInTheDocument();
  });

  it("hides related drafts until they're asked for", async () => {
    show(REVIEWED);
    expect(screen.queryByRole("link", { name: "Whistling" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Show drafts" }));
    expect(screen.getByRole("link", { name: "Whistling" })).toHaveAttribute(
      "href",
      "/neurodiversity/trait-map/whistling",
    );
    expect(screen.getByText("Overlaps with")).toBeInTheDocument();
  });
});
