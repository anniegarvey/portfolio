import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ComparedGroup,
  ComparedTrait,
} from "@/lib/neurodiversity/traitMap/compare";
import type { RelatedTrait } from "@/lib/neurodiversity/traitMap/explore";
import { CompareView } from "./CompareView";

const related = (name: string, relation = "Overlaps with"): RelatedTrait => ({
  id: name.toLowerCase(),
  name,
  subtitle: "Something people do",
  status: "reviewed",
  relation,
});

const trait = (
  over: Partial<ComparedTrait> & { name: string },
): ComparedTrait => ({
  id: over.name.toLowerCase(),
  subtitle: "Something people do",
  description: `About ${over.name}.`,
  kind: "trait",
  status: "reviewed",
  terms: [],
  neurotypes: [],
  side: "both",
  notes: [],
  related: [],
  ...over,
});

const GROUPS: ComparedGroup[] = [
  {
    id: "sensory",
    name: "Sensory",
    traits: [
      trait({
        name: "Stimming",
        neurotypes: [{ id: "autism", name: "Autism", evidence: "diagnostic" }],
        notes: [{ neurotype: "ADHD", note: "Fidgeting counts" }],
        related: [
          related("Routine", "Contrasts with"),
          related("Humming"),
          { ...related("Tension"), status: "draft" },
          related("Masking"),
        ],
      }),
      trait({ name: "Humming" }),
      trait({ name: "Tension", status: "draft", side: "second" }),
    ],
  },
  {
    id: "thinking",
    name: "Thinking",
    traits: [trait({ name: "Routine", side: "first" })],
  },
];

const POSITIONS: Record<string, [number, number]> = {
  stimming: [300, 0],
  humming: [300, 100],
  routine: [0, 200],
  tension: [600, 50],
};

function setup() {
  const view = render(
    <CompareView groups={GROUPS} names={["ADHD", "Autism"]} />,
  );
  return {
    user: userEvent.setup(),
    lines: () => [...view.container.querySelectorAll("path[data-contrast]")],
  };
}

const card = (name: string) => screen.getByRole("button", { name });
const panel = () =>
  within(screen.getByRole("complementary", { name: "Chosen trait" }));

describe("CompareView", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        const [x, y] = POSITIONS[this.getAttribute("data-trait") ?? ""] ?? [
          0, 0,
        ];
        const width = this.hasAttribute("data-trait") ? 200 : 800;
        return new DOMRect(x, y, width, 40);
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("puts traits in a column for each neurotype and one for both", () => {
    setup();
    const cards = (column: string) =>
      within(screen.getByRole("list", { name: column }))
        .getAllByRole("button")
        .map((button) => button.textContent?.trim());
    expect(cards("Both")).toEqual(["Stimming", "Humming"]);
    expect(cards("ADHD so far")).toEqual(["Routine"]);
    expect(screen.queryByRole("list", { name: "Autism so far" })).toBeNull();
  });

  it("describes the chosen trait, and draws lines to the ones on the map", async () => {
    const { user, lines } = setup();
    expect(panel().getByText(/Choose a trait/)).toBeInTheDocument();

    await user.click(card("Stimming"));
    expect(card("Stimming")).toHaveAttribute("aria-pressed", "true");
    expect(panel().getByRole("heading", { name: "Stimming" })).toHaveFocus();
    expect(panel().getByText("About Stimming.")).toBeInTheDocument();
    expect(panel().getByText("Fidgeting counts")).toBeInTheDocument();
    expect(
      panel()
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Routine", "Humming", "Masking", "Stimming: full page"]);

    // Masking isn't on the map, and Tension is a hidden draft
    expect(
      lines().map((line) => [
        line.getAttribute("data-contrast"),
        line.getAttribute("d"),
      ]),
    ).toEqual([
      ["true", "M400 20 C250 20 250 220 100 220"],
      ["false", "M400 20 C550 20 550 120 400 120"],
    ]);
    expect(card("Humming")).toHaveAttribute("data-related", "true");
  });

  it("redraws the lines when the map changes size", async () => {
    let resize = () => {};
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    const { user, lines } = setup();
    await user.click(card("Humming"));
    expect(lines()).toEqual([]);

    await user.click(card("Stimming"));
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 0, 0),
    );
    act(() => resize());
    expect(lines()[0].getAttribute("d")).toBe("M0 0 C0 0 0 0 0 0");
  });

  it("closes from the button, Escape or the card, giving focus back", async () => {
    const { user, lines } = setup();
    await user.click(card("Stimming"));
    await user.click(card("Close"));
    expect(card("Stimming")).toHaveFocus();
    expect(lines()).toEqual([]);

    await user.click(card("Stimming"));
    await user.keyboard("{Escape}");
    expect(card("Stimming")).toHaveFocus();

    await user.click(card("Stimming"));
    await user.click(card("Stimming"));
    expect(card("Stimming")).toHaveAttribute("aria-pressed", "false");
  });

  it("lets go of a chosen draft when drafts are hidden", async () => {
    const { user } = setup();
    await user.click(card("Show drafts"));
    await user.click(card("Tension Draft"));
    expect(
      panel().getByRole("heading", { name: "Tension" }),
    ).toBeInTheDocument();
    await user.click(card("Hide drafts"));
    expect(panel().getByText(/Choose a trait/)).toBeInTheDocument();
  });

  it("switches to a list, and remembers it", async () => {
    const { user } = setup();
    await user.click(card("Show as a list"));
    expect(screen.queryByRole("button", { name: "Stimming" })).toBeNull();
    expect(screen.getByRole("link", { name: "Stimming" })).toBeInTheDocument();
    expect(localStorage.getItem("trait-map-compare")).toBe("list");
    expect(card("Show as a map")).toHaveFocus();
  });
});
