import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ALL_NEIGHBOUR_IDS } from "@/lib/meadowmere/catalog";
import {
  type MeadowmereContextType,
  useMeadowmere,
} from "@/lib/meadowmere/context";
import { todaysErrand } from "@/lib/meadowmere/errandsModule";
import {
  makeMeadowmereContext,
  makeMeadowmereState,
} from "@/lib/meadowmere/testFixtures";
import { NeighbourDialog } from "./NeighbourDialog";

vi.mock("@/lib/meadowmere/context");
vi.mock("@/lib/points/context", () => ({
  usePoints: () => ({ points: 100, spendPoints: vi.fn() }),
}));

const claimQuest = vi.fn();
const claimErrand = vi.fn();
const onClose = vi.fn();

function mock(overrides: Partial<MeadowmereContextType> = {}) {
  vi.mocked(useMeadowmere).mockReturnValue(
    makeMeadowmereContext({ claimQuest, claimErrand, ...overrides }),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date(`${ERRAND_DAY}T12:00:00`));
});

afterEach(() => {
  vi.useRealTimers();
});

const ERRAND_DAY = "2026-09-26";

/** A farm past the first quest, holding whatever today's errand asks for. */
function errandState(stocked: boolean, overrides = {}) {
  const base = makeMeadowmereState({
    completedQuestIds: ["a-bed-for-parsnips"],
    ...overrides,
  });
  const errand = todaysErrand(base, ERRAND_DAY);
  if (errand === null) throw new Error("no errand");
  return {
    errand,
    state: stocked
      ? { ...base, inventory: { [errand.itemId]: errand.amount } }
      : base,
  };
}

describe("NeighbourDialog", () => {
  it("stays shut when nobody is being called on", () => {
    mock();
    render(<NeighbourDialog neighbourId={null} onClose={onClose} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("titles the dialog with the neighbour and introduces them", () => {
    mock();
    render(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Nessa")).toBeInTheDocument();
    expect(screen.getByText("Cook at the Hollow Inn")).toBeInTheDocument();
  });

  it("shows only what this neighbour has asked for", () => {
    mock();
    render(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);

    expect(screen.getByText("What Nessa has asked for")).toBeInTheDocument();
    expect(screen.getByText("A Bed for Parsnips")).toBeInTheDocument();
  });

  it("says so when a neighbour has nothing on", () => {
    mock();
    render(<NeighbourDialog neighbourId="marigold" onClose={onClose} />);
    expect(screen.getByText("Nothing at the moment.")).toBeInTheDocument();
  });

  it("won't let a quest be handed in early", () => {
    mock({
      state: makeMeadowmereState({ inventory: { "parsnip-root": 1 } }),
    });
    render(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);

    expect(
      screen.getByRole("button", { name: "Not ready yet" }),
    ).toBeDisabled();
    expect(screen.getByRole("listitem")).toHaveTextContent(/Parsnip 1\/3/);
  });

  it("hands in a quest whose requirements are met", async () => {
    mock({
      state: makeMeadowmereState({ inventory: { "parsnip-root": 3 } }),
    });
    render(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);

    await userEvent.click(
      screen.getByRole("button", { name: /Hand in .A Bed for Parsnips./ }),
    );
    expect(claimQuest).toHaveBeenCalledWith("a-bed-for-parsnips");
  });

  it("moves focus to the outcome, since the button it replaces was focused", async () => {
    // Rendered already-complete: the badge is what a hand-in leaves behind.
    mock({
      state: makeMeadowmereState({
        completedQuestIds: ["a-bed-for-parsnips"],
      }),
    });
    render(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);

    expect(screen.getByText("Handed in")).toHaveAttribute("tabindex", "-1");
  });

  it("leaves a quest settled on an earlier visit as old news", () => {
    // Opened on a quest that was already complete when the door opened: the
    // badge has been sitting there for days and has nothing to announce.
    mock({
      state: makeMeadowmereState({
        completedQuestIds: ["a-bed-for-parsnips"],
      }),
    });
    render(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);

    expect(screen.getByText("Handed in")).not.toHaveAttribute("data-fresh");
  });

  it("marks the quest just handed in as the thing that just happened", async () => {
    mock({
      state: makeMeadowmereState({ inventory: { "parsnip-root": 3 } }),
    });
    const { rerender } = render(
      <NeighbourDialog neighbourId="nessa" onClose={onClose} />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: /Hand in .A Bed for Parsnips./ }),
    );
    // The context is mocked, so the completion has to be fed back by hand.
    mock({
      state: makeMeadowmereState({
        completedQuestIds: ["a-bed-for-parsnips"],
      }),
    });
    rerender(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);

    expect(screen.getByText("Handed in")).toHaveAttribute("data-fresh", "true");
  });

  it("stops calling a hand-in fresh once the door has shut on it", async () => {
    // The dialog is always mounted and only renders nothing while the door is
    // shut, so its state outlives the visit. Left set, calling on Nessa a week
    // later would replay the badge for a quest settled long ago.
    mock({
      state: makeMeadowmereState({ inventory: { "parsnip-root": 3 } }),
    });
    const { rerender } = render(
      <NeighbourDialog neighbourId="nessa" onClose={onClose} />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: /Hand in .A Bed for Parsnips./ }),
    );

    const settled = makeMeadowmereState({
      completedQuestIds: ["a-bed-for-parsnips"],
    });
    mock({ state: settled });
    rerender(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Close modal" }));

    // Shut, then called on again — the same instance, a later visit.
    rerender(<NeighbourDialog neighbourId={null} onClose={onClose} />);
    rerender(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);

    expect(screen.getByText("Handed in")).not.toHaveAttribute("data-fresh");
  });

  it("shows the giver's thanks once it's done", () => {
    mock({
      state: makeMeadowmereState({
        completedQuestIds: ["a-bed-for-parsnips"],
      }),
    });
    render(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);

    expect(screen.getByText("Handed in")).toBeInTheDocument();
    expect(screen.getByText(/cornflower seeds/)).toBeInTheDocument();
  });

  it("lists open asks first, then the most recently handed in", () => {
    mock({
      state: makeMeadowmereState({
        // The posy was handed in before the harvest table.
        completedQuestIds: [
          "a-bed-for-parsnips",
          "down-to-the-riverbank",
          "clay-for-the-kiln",
          "a-posy-for-the-inn",
          "sweet-on-you",
          "the-harvest-table",
        ],
      }),
    });
    render(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);

    expect(
      screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent),
    ).toEqual([
      "Lanterns for the Fair",
      "The Harvest Table",
      "A Posy for the Inn",
      "A Bed for Parsnips",
    ]);
  });

  it("shows what a handed-in quest gave and, on request, what it asked for", async () => {
    mock({
      state: makeMeadowmereState({
        completedQuestIds: ["a-bed-for-parsnips"],
      }),
    });
    render(<NeighbourDialog neighbourId="nessa" onClose={onClose} />);

    expect(
      screen.getByText(
        "Reward: 3 × Cornflower seeds · Cornflower unlocked · +5 friendship",
      ),
    ).toBeVisible();

    const asked = screen.getByText("What Nessa asked for");
    expect(screen.getByText(/Parsnip × 3/)).not.toBeVisible();
    await userEvent.click(asked);
    expect(screen.getByText(/Parsnip × 3/)).toBeVisible();
  });

  it("closes when asked", async () => {
    mock();
    render(<NeighbourDialog neighbourId="bram" onClose={onClose} />);

    await userEvent.click(screen.getByRole("button", { name: "Close modal" }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("today's errand", () => {
  it("is asked by the neighbour whose turn it is", () => {
    const { errand, state } = errandState(false);
    mock({ state });
    render(
      <NeighbourDialog neighbourId={errand.neighbourId} onClose={onClose} />,
    );

    expect(screen.getByText("Today’s errand")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Not ready yet" }),
    ).toBeDisabled();
  });

  it("isn't asked by anyone else", () => {
    const { errand, state } = errandState(false);
    const other = ALL_NEIGHBOUR_IDS.find((id) => id !== errand.neighbourId);
    mock({ state });
    render(<NeighbourDialog neighbourId={other ?? null} onClose={onClose} />);

    expect(screen.queryByText("Today’s errand")).not.toBeInTheDocument();
  });

  it("hands in a ready errand", async () => {
    const { errand, state } = errandState(true);
    mock({ state });
    render(
      <NeighbourDialog neighbourId={errand.neighbourId} onClose={onClose} />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Hand in today’s errand" }),
    );
    expect(claimErrand).toHaveBeenCalledOnce();
  });

  it("says it is done once handed in today", () => {
    const { errand, state } = errandState(true, {
      lastErrandDate: ERRAND_DAY,
    });
    mock({ state });
    render(
      <NeighbourDialog neighbourId={errand.neighbourId} onClose={onClose} />,
    );

    expect(screen.getByText(/Done today/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Hand in today’s errand" }),
    ).not.toBeInTheDocument();
  });
});
