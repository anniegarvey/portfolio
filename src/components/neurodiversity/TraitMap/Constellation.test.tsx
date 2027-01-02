import {
  act,
  cleanup,
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ConstellationGroup,
  ConstellationTrait,
} from "@/lib/neurodiversity/traitMap/constellation";
import type { TraitDetails } from "@/lib/neurodiversity/traitMap/explore";
import {
  MY_MAP_KEY,
  parseMyMap,
  type TraitAnswer,
} from "@/lib/neurodiversity/traitMap/myMap";
import { Constellation } from "./Constellation";

// Made-up traits, in place of the real ones
vi.mock("@/lib/neurodiversity/traitMap/shareOrder", () => ({
  SHARE_ORDER: ["tapping", "humming"],
}));

const trait = (
  name: string,
  x: number,
  y: number,
  over: Partial<ConstellationTrait> = {},
): ConstellationTrait => ({
  id: name.toLowerCase(),
  name,
  subtitle: "Something people do",
  status: "reviewed",
  scale: { version: 1, low: "Rarely", mid: "Often", high: "Always" },
  place: { x, y },
  related: [],
  ...over,
});

const GROUPS: ConstellationGroup[] = [
  {
    id: "sensory",
    name: "Sensory",
    centre: { x: 0, y: 0 },
    traits: [
      trait("Humming", -100, 0, {
        related: [
          { id: "tapping", relation: "Overlaps with" },
          { id: "patterns", relation: "Contrasts with" },
        ],
      }),
      trait("Tapping", 100, 0, {
        related: [{ id: "humming", relation: "Overlaps with" }],
      }),
    ],
  },
  {
    id: "thinking",
    name: "Thinking",
    centre: { x: 0, y: 500 },
    traits: [
      trait("Patterns", 0, 500, {
        related: [{ id: "humming", relation: "Contrasts with" }],
      }),
      trait("Counting", 0, 600, { status: "draft" }),
    ],
  },
];

const ANSWERS: Record<string, TraitAnswer> = {
  humming: { answer: 4, scaleVersion: 1, effect: "both" },
  tapping: { answer: 3, scaleVersion: 1, effect: "hard" },
  patterns: { answer: 0, scaleVersion: 1 },
};

const sky = () => screen.getByRole("application");
const star = (id: string) => {
  const found = sky().querySelector(`[data-star="${id}"]`);
  const at = /translate\((\S+) (\S+)\)/.exec(
    found?.getAttribute("transform") ?? "",
  );
  return at && { x: Number(at[1]), y: Number(at[2]) };
};
const starAt = (id: string) => {
  const at = star(id);
  if (!at) throw new Error(`No star for ${id}`);
  return at;
};
const groupName = (id: string) => {
  const name = sky().querySelector(`[data-group="${id}"]`);
  if (!name) throw new Error(`No name for ${id}`);
  return name;
};
const gap = () => starAt("tapping").x - starAt("humming").x;
const links = () => [...sky().querySelectorAll("line")];

function setup(answers: Record<string, TraitAnswer> = ANSWERS) {
  localStorage.setItem(MY_MAP_KEY, JSON.stringify({ format: 1, answers }));
  render(<Constellation groups={GROUPS} />);
  return userEvent.setup();
}

const pointer = (
  type: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel",
  clientX: number,
  clientY: number,
  pointerId = 1,
) => fireEvent[type](sky(), { clientX, clientY, pointerId });

function click({ x, y }: { x: number; y: number }) {
  pointer("pointerDown", x, y);
  pointer("pointerUp", x, y);
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(700);
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("what it shows", () => {
  it("draws bigger stars for higher scores, and links strong ones", () => {
    setup();
    const scale = (id: string) =>
      Number(
        /scale\((\S+)\)/.exec(
          sky().querySelector(`[data-star="${id}"]`)?.innerHTML ?? "",
        )?.[1],
      );
    expect(scale("humming")).toBeGreaterThan(scale("tapping"));
    expect(scale("patterns")).toBeNaN();
    expect(links()).toHaveLength(1);
    expect(within(sky()).getByText("Humming")).toBeInTheDocument();
  });

  it("hides drafts until asked", async () => {
    const user = setup();
    expect(star("counting")).toBeNull();
    await user.click(screen.getByText("About this map"));
    await user.click(screen.getByRole("button", { name: "Show drafts" }));
    expect(star("counting")).not.toBeNull();
  });

  it("splits the names of groups over two lines when there's no room", () => {
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(80);
    localStorage.clear();
    const [sensory, thinking] = GROUPS;
    render(
      <Constellation
        groups={[{ ...sensory, name: "Senses and sensations" }, thinking]}
      />,
    );
    const lines = (id: string) =>
      [...groupName(id).querySelectorAll("tspan")].map(
        ({ textContent }) => textContent,
      );
    expect(lines("sensory")).toEqual(["Senses and", "sensations"]);
    expect(lines("thinking")).toEqual(["Thinking"]);
  });

  it("says what the map is for until something is scored", () => {
    setup({});
    expect(screen.getByText(/it’ll light up/)).toBeInTheDocument();
    expect(screen.getAllByText(/can’t diagnose anything/)).not.toHaveLength(0);
  });

  it("shrinks the help to a button, and remembers that", async () => {
    const user = setup({});
    await user.click(
      screen.getByRole("button", { name: "Shrink to a button" }),
    );
    expect(screen.queryByText(/it’ll light up/)).toBeNull();
    const help = screen.getByRole("button", { name: "How this map works" });
    expect(help).toHaveFocus();
    cleanup();

    render(<Constellation groups={GROUPS} />);
    expect(screen.queryByText(/it’ll light up/)).toBeNull();
    await user.click(
      screen.getByRole("button", { name: "How this map works" }),
    );
    expect(screen.getByText(/it’ll light up/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Shrink to a button" }),
    ).toHaveFocus();
  });

  it("starts with the help as a button once something is scored", () => {
    setup();
    expect(screen.queryByText(/it’ll light up/)).toBeNull();
    expect(
      screen.getByRole("button", { name: "How this map works" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Talk to a doctor if/)).toBeInTheDocument();
  });

  it("links to the other views", () => {
    setup();
    const views = within(
      screen.getByRole("navigation", { name: "Trait map views" }),
    ).getAllByRole("link");
    expect(views.map(({ textContent }) => textContent)).toEqual([
      "Constellation",
      "Score as a list",
      "See as lines",
      "All traits",
      "Sources",
    ]);
    expect(views[0]).toHaveAttribute("aria-current", "page");
  });

  it("says when the saved map can't be read", () => {
    localStorage.setItem(MY_MAP_KEY, "{ not json");
    render(<Constellation groups={GROUPS} />);
    expect(screen.getByText(/can’t be read/)).toBeInTheDocument();
  });

  it("fits a new size until the view is changed", () => {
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
    setup();
    const before = gap();
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300);
    act(() => resize());
    expect(gap()).toBeLessThan(before);
  });
});

describe("on paper", () => {
  const paper = () =>
    screen.getByRole("img", { name: "Your constellation", hidden: true });

  it("shows the whole constellation, whatever is on screen", async () => {
    const user = setup();
    const before = paper().innerHTML;
    await user.click(screen.getByRole("button", { name: "Zoom in" }));
    click(starAt("humming"));
    expect(paper().innerHTML).toBe(before);
  });

  it("names every score, beside or above the star if there's no room below", () => {
    const close = [
      trait("Clicking", 0, 0),
      trait("Clapping", 24, 0),
      trait("Snapping", 90, 0),
      trait("Humming", -80, 0),
      trait("Unscored", 0, 300),
    ];
    localStorage.setItem(
      MY_MAP_KEY,
      JSON.stringify({
        format: 1,
        answers: {
          clicking: { answer: 1, scaleVersion: 1 },
          clapping: { answer: 0, scaleVersion: 1 },
          snapping: { answer: 0, scaleVersion: 1 },
          humming: { answer: 0, scaleVersion: 1 },
        },
      }),
    );
    // Far away, so that everything has to be drawn small
    const far = {
      ...GROUPS[1],
      centre: { x: 0, y: 2000 },
      traits: [trait("Patterns", 0, 2000)],
    };
    render(<Constellation groups={[{ ...GROUPS[0], traits: close }, far]} />);
    const y = (name: string) =>
      Number(
        within(paper()).getByText(name).closest("text")?.getAttribute("y"),
      );
    expect(y("Clapping")).toBeLessThan(y("Clicking"));
    const x = (name: string) =>
      Number(within(paper()).getByText(name).getAttribute("x"));
    expect(x("Snapping")).toBeGreaterThan(x("Clicking"));
    expect(x("Humming")).toBeLessThan(x("Clicking"));
    expect(within(paper()).queryByText("Unscored")).toBeNull();
  });

  it("doesn't cover the dot of a zero with another name", () => {
    localStorage.setItem(
      MY_MAP_KEY,
      JSON.stringify({
        format: 1,
        answers: {
          clicking: { answer: 1, scaleVersion: 1 },
          clapping: { answer: 0, scaleVersion: 1 },
        },
      }),
    );
    // Scoring nothing, but right where the first name would go
    const traits = [trait("Clicking", 0, 0), trait("Clapping", 0, 14)];
    render(<Constellation groups={[{ ...GROUPS[0], traits }]} />);
    const y = (element: Element | null) => Number(element?.getAttribute("y"));
    const star = paper().querySelector('[data-star="clicking"]');
    const [, starY] = star?.getAttribute("transform")?.match(/ ([\d.]+)/) ?? [];
    const name = within(paper()).getByText("Clicking").closest("text");
    expect(y(name)).toBeLessThan(Number(starY) + 5);
  });

  it("numbers the stars with no room for a name, and lists them below", () => {
    const names = ["Clicking", "Clapping", "Snapping", "Humming", "Tapping"];
    localStorage.setItem(
      MY_MAP_KEY,
      JSON.stringify({
        format: 1,
        answers: Object.fromEntries(
          names.map((name) => [
            name.toLowerCase(),
            { answer: 2, scaleVersion: 1 },
          ]),
        ),
      }),
    );
    // All in the same place, with room for a name on each side
    const traits = names.map((name) => trait(name, 0, 0));
    render(<Constellation groups={[{ ...GROUPS[0], traits }]} />);
    const list = screen.getByRole("list", {
      name: "Numbered stars",
      hidden: true,
    });
    const items = within(list).getAllByRole("listitem", { hidden: true });
    expect(items.map((item) => item.textContent)).toEqual(["1 Tapping"]);
    expect(within(paper()).getByText("1")).toBeInTheDocument();
    expect(within(paper()).getByText("Humming")).toBeInTheDocument();
    expect(within(paper()).queryByText("Tapping")).toBeNull();
  });

  it("has no numbered list when every name fits", () => {
    setup();
    expect(
      screen.queryByRole("list", { name: "Numbered stars", hidden: true }),
    ).toBeNull();
  });
});

describe("choosing a trait", () => {
  it("shows its answer and all its links when clicked", () => {
    setup();
    const { x, y } = starAt("humming");
    click({ x: x + 5, y: y - 5 });
    expect(screen.getByRole("heading", { name: "Humming" })).toBeVisible();
    expect(screen.getByText(/4 out of 4\. Both helps and/)).toBeVisible();
    expect(links()).toHaveLength(2);
    expect(links()[0]).toHaveAttribute("data-chosen", "true");

    click({ x: 5, y: 690 });
    expect(screen.queryByRole("heading", { name: "Humming" })).toBeNull();
  });

  it("finds one from the menu and moves to it", async () => {
    const user = setup();
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Find a trait" }),
      "Patterns",
    );
    expect(screen.getByRole("heading", { name: "Patterns" })).toBeVisible();
    expect(screen.getByText(/0 out of 4/)).toBeVisible();
    // In the middle of the space beside the panel
    expect(starAt("patterns").x).toBeCloseTo(270);
    expect(
      screen.getByRole("combobox", { name: "Find a trait" }),
    ).toHaveFocus();
  });

  it("goes to a related trait, taking the keyboard along", async () => {
    const user = setup({
      ...ANSWERS,
      patterns: { answer: "not-sure", scaleVersion: 1, effect: "depends" },
      tapping: { answer: "skip", scaleVersion: 1 },
    });
    click(starAt("humming"));
    await user.click(
      screen.getByRole("button", { name: "Contrasts with Patterns" }),
    );
    expect(screen.getByRole("heading", { name: "Patterns" })).toHaveFocus();
    expect(screen.getByText(/Not sure\. Depends/)).toBeVisible();

    await user.click(
      screen.getByRole("button", { name: "Contrasts with Humming" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Overlaps with Tapping" }),
    );
    expect(screen.getByText("Skipped.", { exact: false })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(sky()).toHaveFocus();
  });

  it("says when a trait hasn't been answered", () => {
    setup({ humming: { answer: 2, scaleVersion: 1, effect: "helps" } });
    click(starAt("tapping"));
    expect(screen.getByText(/Not answered yet/)).toBeVisible();
  });

  it.each([
    ["at the bottom of a phone", 390, 260],
    ["at the side of a wide screen", 1000, 351],
  ])("moves a star clear of the panel %s", (_where, width, below) => {
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(width);
    setup();
    act(() => sky().focus());
    // Drag it to where the panel goes
    const { x, y } = starAt("patterns");
    pointer("pointerDown", 10, 10);
    pointer("pointerMove", 10 + width - 60 - x, 10 + 600 - y);
    pointer("pointerUp", 10 + width - 60 - x, 10 + 600 - y);
    expect(starAt("patterns").y).toBeCloseTo(600);
    click(starAt("patterns"));
    expect(starAt("patterns").y).toBeLessThan(below);
    expect(starAt("patterns").x).toBeLessThan(width - 100);
  });

  it("leaves the sky still if the star is clear of the panel", () => {
    setup();
    const before = starAt("humming");
    click(before);
    expect(starAt("humming")).toEqual(before);
  });
});

describe("keeping the place", () => {
  it("puts the chosen trait in the address, and takes it out again", async () => {
    const user = setup();
    click(starAt("humming"));
    expect(window.location.search).toBe("?trait=humming");
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(window.location.href).toBe("http://localhost:3000/");
  });

  it("opens the trait that's in the address, close up", () => {
    window.history.replaceState(null, "", "/?trait=patterns");
    setup();
    expect(screen.getByRole("heading", { name: "Patterns" })).toBeVisible();
    expect(starAt("patterns").x).toBeCloseTo(270);
  });

  it("ignores a trait that doesn't exist", () => {
    window.history.replaceState(null, "", "/?trait=nope");
    setup();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });
});

describe("reading about a trait", () => {
  const details: TraitDetails = {
    trait: {
      id: "humming",
      name: "Humming",
      subtitle: "Something people do",
      kind: "trait",
      names: [],
      domain: "sensory",
      neurotypes: [
        { id: "adhd", evidence: "research", criteria: [], sources: ["a"] },
      ],
      examples: [],
      can_help: [],
      can_be_hard: [],
      strategies: [],
      status: "reviewed",
      description: "A low tune.",
    },
    cited: [{ id: "a", citation: "Paper A", type: "peer-reviewed" }],
    neurotypeNames: { adhd: "ADHD" },
  };
  const readMore = () =>
    screen.getByRole("button", { name: "Read more about Humming" });

  it("shows its page's details in place of the score, and goes back", async () => {
    const fetched = vi.fn(async (_url: string) => Response.json(details));
    vi.stubGlobal("fetch", fetched);
    const user = setup();
    click(starAt("humming"));
    await user.click(readMore());
    expect(await screen.findByText("A low tune.")).toBeVisible();
    expect(fetched.mock.calls[0][0]).toBe(
      "/neurodiversity/trait-map/humming/details",
    );
    expect(screen.getByText("ADHD")).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 3, name: "Sources" }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open full page" }),
    ).toHaveAttribute("href", "/neurodiversity/trait-map/humming");
    expect(screen.queryByRole("radio")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Back to scoring" }));
    expect(screen.getByRole("radio", { checked: true })).toBeVisible();
    expect(readMore()).toHaveFocus();
  });

  it("says so when they can't be loaded", async () => {
    vi.stubGlobal("fetch", async () => new Response(null, { status: 500 }));
    const user = setup();
    click(starAt("humming"));
    await user.click(readMore());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "couldn’t be loaded",
    );
  });
});

describe("under a mouse", () => {
  const over = () => sky().getAttribute("data-over");

  it("shows what a click would choose", () => {
    setup();
    const { x, y } = starAt("humming");
    pointer("pointerMove", x + 12, y - 12);
    expect(over()).toBe("trait");
    expect(
      sky().querySelector('[data-star="humming"] [data-over]'),
    ).toBeInTheDocument();
    pointer("pointerMove", 5, 690);
    expect(over()).toBeNull();

    const name = groupName("sensory");
    pointer(
      "pointerMove",
      Number(name.getAttribute("x")),
      Number(name.getAttribute("y")) - 4,
    );
    expect(over()).toBe("group");
    fireEvent.pointerLeave(sky());
    expect(over()).toBeNull();
  });

  it("chooses a trait by its name too, even beside another star", () => {
    localStorage.setItem("trait-map-drafts", "show");
    const beside = trait("Clicking", -78, 26);
    render(
      <Constellation
        groups={[{ ...GROUPS[0], traits: [...GROUPS[0].traits, beside] }]}
      />,
    );
    const name = within(sky()).getByText("Humming").closest("text");
    click({
      x: Number(name?.getAttribute("x")) + 20,
      y: Number(name?.getAttribute("y")) - 5,
    });
    expect(screen.getByRole("heading", { name: "Humming" })).toBeVisible();
  });
});

describe("fullscreen", () => {
  const leave = () => screen.getByRole("button", { name: "Leave fullscreen" });

  it("leaves only the stars and the zoom buttons, where the browser can't help", async () => {
    const user = setup({});
    await user.click(screen.getByRole("button", { name: "Fullscreen" }));
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByText("About this map")).toBeNull();
    expect(screen.queryByText(/it’ll light up/)).toBeNull();
    expect(leave()).toHaveFocus();
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeVisible();

    click(starAt("humming"));
    expect(screen.getByRole("heading", { name: "Humming" })).toBeVisible();
    await user.click(leave());
    expect(
      screen.getByRole("combobox", { name: "Find a trait" }),
    ).toBeVisible();
  });

  it("follows the browser in and out of fullscreen", async () => {
    let filling: Element | null = null;
    const change = (element: Element | null) => {
      filling = element;
      act(() => {
        document.dispatchEvent(new Event("fullscreenchange"));
      });
    };
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      get: () => filling,
    });
    const page = Element.prototype;
    page.requestFullscreen = vi.fn(async function (this: Element) {
      change(this);
    });
    document.exitFullscreen = vi.fn(async () => change(null));

    const user = setup();
    const enter = () =>
      user.click(screen.getByRole("button", { name: "Fullscreen" }));
    await enter();
    expect(filling).toBe(screen.getByRole("main"));
    // Escape
    change(null);
    await enter();
    await user.click(leave());
    expect(document.exitFullscreen).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("combobox", { name: "Find a trait" }),
    ).toBeVisible();

    Reflect.deleteProperty(document, "fullscreenElement");
    Reflect.deleteProperty(document, "exitFullscreen");
    Reflect.deleteProperty(page, "requestFullscreen");
  });
});

describe("scoring a trait", () => {
  const saved = () =>
    parseMyMap(localStorage.getItem(MY_MAP_KEY) ?? "")?.answers;

  it("lights up its star, and keeps the other answers", async () => {
    const user = setup({ humming: ANSWERS.humming });
    click(starAt("tapping"));
    await user.click(screen.getByRole("radio", { name: "4 Always" }));
    expect(saved()).toEqual({
      humming: ANSWERS.humming,
      tapping: { answer: 4, scaleVersion: 1 },
    });
    expect(screen.getByText("Tapping. 4 out of 4.")).toBeInTheDocument();
    expect(links()).toHaveLength(1);

    await user.selectOptions(
      screen.getByRole("combobox", { name: /affect you/ }),
      "Mostly helps",
    );
    expect(saved()?.tapping).toMatchObject({ answer: 4, effect: "helps" });
    await user.click(screen.getByRole("radio", { name: "Skip" }));
    expect(saved()?.tapping).toEqual({ answer: "skip", scaleVersion: 1 });
    expect(screen.queryByRole("combobox", { name: /affect you/ })).toBeNull();
  });

  it("asks whether an answer to an older scale still fits", async () => {
    const user = setup({ humming: { answer: 3, scaleVersion: 9 } });
    click(starAt("humming"));
    await user.click(screen.getByRole("button", { name: "It still fits" }));
    expect(saved()?.humming).toEqual({ answer: 3, scaleVersion: 1 });
    expect(screen.getByRole("radio", { checked: true })).toHaveFocus();
  });

  it("says so when an answer can't be saved", async () => {
    const user = setup();
    click(starAt("humming"));
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await user.click(screen.getByRole("radio", { name: "Not sure" }));
    expect(screen.getByRole("alert")).toHaveTextContent("couldn’t be saved");
  });

  it("doesn't score over a map that can't be read", () => {
    localStorage.setItem(MY_MAP_KEY, "{ not json");
    render(<Constellation groups={GROUPS} />);
    click(starAt("humming"));
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText(/can’t be read/)).toBeVisible();
  });
});

describe("moving and zooming", () => {
  it("drags without choosing anything", () => {
    setup();
    const before = starAt("humming");
    pointer("pointerMove", 0, 0);
    pointer("pointerDown", before.x, before.y);
    pointer("pointerMove", before.x + 3, before.y);
    expect(starAt("humming")).toEqual(before);
    pointer("pointerMove", before.x + 40, before.y + 30);
    pointer("pointerUp", before.x + 40, before.y + 30);
    expect(starAt("humming").x).toBeCloseTo(before.x + 40);
    expect(starAt("humming").y).toBeCloseTo(before.y + 30);
    expect(screen.queryByRole("heading", { name: "Humming" })).toBeNull();
  });

  it("zooms when two fingers move apart", () => {
    setup();
    const before = gap();
    pointer("pointerDown", 450, 350, 1);
    pointer("pointerDown", 550, 350, 2);
    pointer("pointerMove", 600, 350, 2);
    expect(gap()).toBeCloseTo(before * 1.5);
    pointer("pointerCancel", 600, 350, 2);
    pointer("pointerUp", 450, 350, 1);
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it.each([
    ["a mouse", { deltaY: -100 }],
    ["a trackpad pinch", { deltaY: -10, ctrlKey: true }],
    ["a mouse that counts in lines", { deltaY: -3, deltaMode: 1 }],
  ])("zooms with %s instead of scrolling the page", (_device, init) => {
    setup();
    const before = gap();
    const event = createEvent.wheel(sky(), init);
    fireEvent(sky(), event);
    expect(event.defaultPrevented).toBe(true);
    expect(gap()).toBeGreaterThan(before);
  });

  it("works from the keyboard", async () => {
    const user = setup();
    const before = starAt("humming");
    const gapBefore = gap();
    act(() => sky().focus());
    await user.keyboard("{ArrowRight}{ArrowDown}");
    expect(starAt("humming").x).toBeCloseTo(before.x - 70);
    expect(starAt("humming").y).toBeCloseTo(before.y - 70);
    await user.keyboard("{ArrowLeft}{ArrowUp}");
    expect(starAt("humming").x).toBeCloseTo(before.x);
    await user.keyboard("+=");
    expect(gap()).toBeCloseTo(gapBefore * 1.3 * 1.3);
    await user.keyboard("-");
    expect(gap()).toBeCloseTo(gapBefore * 1.3);
    await user.keyboard("0x");
    expect(gap()).toBeCloseTo(gapBefore);

    click(starAt("humming"));
    await user.keyboard("{Control>}+{/Control}{Escape}");
    expect(gap()).toBeCloseTo(gapBefore);
    expect(screen.queryByRole("heading", { name: "Humming" })).toBeNull();
  });

  it("has buttons for zooming", async () => {
    const user = setup();
    const before = gap();
    await user.click(screen.getByRole("button", { name: "Zoom in" }));
    await user.click(screen.getByRole("button", { name: "Zoom in" }));
    await user.click(screen.getByRole("button", { name: "Zoom out" }));
    expect(gap()).toBeCloseTo(before * 1.4);
    await user.click(screen.getByRole("button", { name: "Show everything" }));
    expect(gap()).toBeCloseTo(before);
  });

  it("zooms to a circle when its name is clicked", () => {
    setup();
    const before = gap();
    const name = groupName("sensory");
    click({
      x: Number(name.getAttribute("x")),
      y: Number(name.getAttribute("y")) - 4,
    });
    expect(gap()).toBeGreaterThan(before);
  });

  it("travels there in steps when motion is fine", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    setup();
    const before = gap();
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    const zoomed = gap();
    fireEvent.click(screen.getByRole("button", { name: "Show everything" }));
    act(() => vi.advanceTimersByTime(100));
    expect(gap()).toBeLessThan(zoomed);
    expect(gap()).toBeGreaterThan(before);
    act(() => vi.advanceTimersByTime(400));
    expect(gap()).toBeCloseTo(before);
    vi.useRealTimers();
  });
});

describe("a shared map", () => {
  const open = (address = "/#map=1L") => {
    window.history.replaceState(null, "", address);
    return setup({ humming: { answer: 4, scaleVersion: 1 } });
  };
  const saved = () =>
    parseMyMap(localStorage.getItem(MY_MAP_KEY) ?? "")?.answers;
  const find = (name: string) =>
    userEvent.selectOptions(screen.getByRole("combobox"), name);

  it("shows their answers, which can't be changed", async () => {
    open();
    expect(screen.getByText(/shared as a link/)).toBeInTheDocument();
    await find("Tapping");
    expect(screen.getByText("Their answer:").parentElement).toHaveTextContent(
      "Their answer: 3 out of 4. Mostly helps.",
    );
    expect(screen.queryByRole("radio")).toBeNull();
    expect(window.location.search).toBe("?trait=tapping");
    expect(window.location.hash).toBe("#map=1L");
  });

  it("stays when a source's number changes the address", () => {
    open();
    act(() => {
      window.history.replaceState(null, "", "/#source-one");
      window.dispatchEvent(new Event("hashchange"));
    });
    expect(screen.getByText(/shared as a link/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See as lines" })).toHaveAttribute(
      "href",
      "/neurodiversity/trait-map/my-map/lines#map=1L",
    );
    expect(
      screen.getByRole("link", { name: "Score as a list" }),
    ).toHaveAttribute("href", "/neurodiversity/trait-map/my-map");
  });

  it("goes back to the visitor's own map", async () => {
    const user = open();
    await user.click(screen.getByRole("button", { name: "Go to my own map" }));
    expect(screen.queryByText(/shared as a link/)).toBeNull();
    expect(window.location.hash).toBe("");
    await find("Humming");
    expect(screen.getByRole("radio", { name: /^4/ })).toBeChecked();
  });

  it("asks before it replaces the visitor's own", async () => {
    const user = open();
    const save = () =>
      user.click(screen.getByRole("button", { name: "Save as my map" }));
    await save();
    await user.click(
      screen.getByRole("button", { name: "Keep the current one" }),
    );
    expect(saved()).toHaveProperty("humming");
    await save();
    await user.click(screen.getByRole("button", { name: "Replace my map" }));
    expect(saved()).toEqual({
      tapping: { answer: 3, scaleVersion: 1, effect: "helps" },
    });
    expect(screen.queryByText(/shared as a link/)).toBeNull();
  });

  it("saves straight away when there's nothing to replace", async () => {
    window.history.replaceState(null, "", "/#map=1E");
    render(<Constellation groups={GROUPS} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Save as my map" }),
    );
    expect(saved()).toHaveProperty("tapping");
  });

  it("stays open when it can't be saved", async () => {
    window.history.replaceState(null, "", "/#map=1E");
    render(<Constellation groups={GROUPS} />);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Save as my map" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent("couldn’t be saved");
    expect(screen.getByText(/shared as a link/)).toBeInTheDocument();
  });

  it("says when the link is broken", () => {
    open("/#map=1.");
    expect(screen.getByText(/link’s map can’t be read/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save as my map" })).toBeNull();
  });
});
