import { DndContext } from "@dnd-kit/core";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Activity } from "@/lib/energy-planner/schema";
import { IdeasShelf } from "./IdeasShelf";

vi.mock("@/lib/energy-planner/context", () => ({
  useEnergyPlanner: vi.fn(),
}));
vi.mock("@/lib/points/context", () => ({
  usePoints: () => ({ awardPoints: vi.fn() }),
}));

import { useEnergyPlanner } from "@/lib/energy-planner/context";

const DAY = 24 * 60 * 60 * 1000;

const idea = (
  title: string,
  daysAgo: number,
  energyCost: Record<string, number>,
  helpers?: string[],
): Activity => ({
  id: title,
  title,
  createdAt: new Date(Date.now() - daysAgo * DAY),
  energyCost,
  helpers,
});

const IDEAS = [
  idea("Sort the photo backup", 35, { executive: 25 }),
  idea("Ask Jo about the allotment", 4, { social: 10 }, ["Coffee"]),
  idea("Repot the monstera", 0, { physical: 15, executive: 5 }),
];

const onEdit = vi.fn();
const removeActivity = vi.fn();

function Shelf({ ideas }: { ideas: Activity[] }) {
  const [minimised, setMinimised] = useState(false);
  return (
    <IdeasShelf
      ideas={ideas}
      minimised={minimised}
      onEditActivity={onEdit}
      onMinimisedChange={setMinimised}
    />
  );
}

function renderShelf(ideas = IDEAS) {
  return render(
    <DndContext>
      <Shelf ideas={ideas} />
    </DndContext>,
  );
}

const titles = () =>
  within(screen.getByTestId("ideas-shelf"))
    .getAllByRole("button", { name: /^(?!Drag)/ })
    .filter((b) => IDEAS.some((i) => i.title === b.textContent))
    .map((b) => b.textContent);

// jsdom has no pointer-capture API, which Radix Select drives its trigger with
beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
});

describe("IdeasShelf", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(useEnergyPlanner).mockReturnValue({
      energyTypes: [
        { id: "physical", label: "Physical", color: "#14b8a6" },
        { id: "social", label: "Social", color: "#f43f5e" },
        { id: "executive", label: "Executive", color: "#f97316" },
      ],
      removeActivity,
      // biome-ignore lint/suspicious/noExplicitAny: test mock
    } as any);
  });

  it("opens the full list from All activities", async () => {
    const onOpenAllActivities = vi.fn();
    render(
      <DndContext>
        <IdeasShelf
          ideas={IDEAS}
          minimised={false}
          onEditActivity={vi.fn()}
          onMinimisedChange={vi.fn()}
          onOpenAllActivities={onOpenAllActivities}
        />
      </DndContext>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "All activities" }),
    );
    expect(onOpenAllActivities).toHaveBeenCalledOnce();
  });

  describe("pages", () => {
    // Twelve ideas, newest first: Idea 1 is the newest
    const MANY = Array.from({ length: 12 }, (_, i) =>
      idea(`Idea ${i + 1}`, i, { physical: 5 }),
    );
    const shownTitles = () =>
      MANY.map((i) => i.title).filter((t) => screen.queryByText(t));

    it("shows 5 at a time, with next and previous", async () => {
      const user = userEvent.setup();
      renderShelf(MANY);
      expect(shownTitles()).toEqual(MANY.slice(0, 5).map((i) => i.title));
      expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

      await user.click(screen.getByRole("button", { name: "Next" }));
      await user.click(screen.getByRole("button", { name: "Next" }));
      expect(screen.getByText("Page 3 of 3")).toBeInTheDocument();
      expect(shownTitles()).toEqual(["Idea 11", "Idea 12"]);
      expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

      await user.click(screen.getByRole("button", { name: "Previous" }));
      expect(shownTitles()).toEqual(MANY.slice(5, 10).map((i) => i.title));
    });

    it("changes how many show a page, and remembers it", async () => {
      const user = userEvent.setup();
      renderShelf(MANY);
      await user.click(screen.getByRole("button", { name: "Next" }));
      await user.click(screen.getByRole("combobox", { name: "Ideas a page" }));
      await user.click(screen.getByRole("option", { name: "10 a page" }));

      // Back to the first page, so the list doesn't jump to the middle
      expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
      expect(shownTitles()).toHaveLength(10);
      expect(localStorage.getItem("energy-planner-ideas-per-page")).toBe("10");

      await user.click(screen.getByRole("combobox", { name: "Ideas a page" }));
      await user.click(screen.getByRole("option", { name: "Show all" }));
      expect(shownTitles()).toHaveLength(12);
      expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    });

    it("starts at a remembered page size", () => {
      localStorage.setItem("energy-planner-ideas-per-page", "20");
      renderShelf(MANY);
      expect(shownTitles()).toHaveLength(12);
    });

    it("ignores a page size it doesn't offer", () => {
      localStorage.setItem("energy-planner-ideas-per-page", "7");
      renderShelf(MANY);
      expect(shownTitles()).toHaveLength(5);
    });

    it("needs no pages for 5 or fewer", () => {
      renderShelf(MANY.slice(0, 5));
      expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    });

    it("drops back a page when the last idea on it goes", async () => {
      const user = userEvent.setup();
      const { rerender } = renderShelf(MANY.slice(0, 6));
      await user.click(screen.getByRole("button", { name: "Next" }));
      expect(shownTitles()).toEqual(["Idea 6"]);
      rerender(
        <DndContext>
          <Shelf ideas={MANY.slice(0, 5)} />
        </DndContext>,
      );
      expect(shownTitles()).toHaveLength(5);
    });
  });

  it("minimises to its heading and opens again", async () => {
    const user = userEvent.setup();
    renderShelf();

    await user.click(screen.getByRole("button", { name: "Minimise ideas" }));

    expect(
      screen.getByRole("heading", { name: "Waiting to be planned (3)" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Repot the monstera")).not.toBeVisible();
    expect(
      screen.queryByRole("combobox", { name: "Sort ideas" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show ideas" }));

    expect(screen.getByText("Repot the monstera")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Minimise ideas" }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("deletes an idea once confirmed", async () => {
    const user = userEvent.setup();
    renderShelf();
    const card = screen.getByText("Repot the monstera").closest("article");

    await user.click(
      within(card as HTMLElement).getByRole("button", {
        name: "Delete activity",
      }),
    );
    const dialog = screen.getByRole("dialog", { name: "Delete idea?" });
    expect(dialog).toHaveTextContent("Repot the monstera");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(removeActivity).toHaveBeenCalledWith("Repot the monstera");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps an idea when deleting is cancelled", async () => {
    const user = userEvent.setup();
    renderShelf();

    await user.click(
      screen.getAllByRole("button", { name: "Delete activity" })[0],
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(removeActivity).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("explains itself when there are no ideas", () => {
    renderShelf([]);
    expect(
      screen.getByRole("heading", { name: "Waiting to be planned (0)" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/drag them into the day/)).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("lists ideas newest first, with how long each has waited", () => {
    renderShelf();
    expect(
      screen.getByRole("heading", { name: "Waiting to be planned (3)" }),
    ).toBeInTheDocument();
    expect(titles()).toEqual([
      "Repot the monstera",
      "Ask Jo about the allotment",
      "Sort the photo backup",
    ]);
    expect(screen.getByText("Today")).toBeInTheDocument();
    expect(screen.getByText("4 days")).toBeInTheDocument();
    expect(screen.getByText("5 weeks")).toBeInTheDocument();
    expect(screen.getByText("Coffee")).toBeInTheDocument();
  });

  it("gives each idea a drag handle", () => {
    renderShelf();
    expect(
      screen.getByRole("button", {
        name: "Drag into the day: Repot the monstera",
      }),
    ).toBeInTheDocument();
  });

  it("opens an idea for editing from its name", async () => {
    renderShelf();
    await userEvent.click(screen.getByText("Sort the photo backup"));
    expect(onEdit).toHaveBeenCalledWith(IDEAS[0]);
  });

  it("re-sorts and remembers the choice", async () => {
    renderShelf();
    await userEvent.click(screen.getByRole("combobox", { name: "Sort ideas" }));
    await userEvent.click(
      screen.getByRole("option", { name: "Most energy first" }),
    );

    expect(titles()).toEqual([
      "Sort the photo backup",
      "Repot the monstera",
      "Ask Jo about the allotment",
    ]);
    expect(localStorage.getItem("energy-planner-idea-sort")).toBe(
      "most-energy",
    );
  });

  it("offers each helper the ideas use as a sort", async () => {
    localStorage.setItem("energy-planner-idea-sort", "helper:Coffee");
    renderShelf();
    expect(titles()[0]).toBe("Ask Jo about the allotment");

    await userEvent.click(screen.getByRole("combobox", { name: "Sort ideas" }));
    expect(
      screen.getByRole("option", { name: "Coffee first" }),
    ).toBeInTheDocument();
  });

  it("falls back to newest first when a remembered helper is no longer used", () => {
    localStorage.setItem("energy-planner-idea-sort", "helper:Candle");
    renderShelf();
    expect(titles()[0]).toBe("Repot the monstera");
  });

  it("keeps a remembered helper sort when the spelling changes", () => {
    localStorage.setItem("energy-planner-idea-sort", "helper:COFFEE");
    renderShelf();
    expect(titles()[0]).toBe("Ask Jo about the allotment");
    expect(
      screen.getByRole("combobox", { name: "Sort ideas" }),
    ).toHaveTextContent("Coffee first");
  });
});
