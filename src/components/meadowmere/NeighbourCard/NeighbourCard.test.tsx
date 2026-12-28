import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { EXTRA_GIFT_COST } from "@/lib/meadowmere/catalog";
import {
  type MeadowmereContextType,
  useMeadowmere,
} from "@/lib/meadowmere/context";
import {
  makeMeadowmereContext,
  makeMeadowmereState,
} from "@/lib/meadowmere/testFixtures";
import { NeighbourCard } from "./NeighbourCard";

vi.mock("@/lib/meadowmere/context");

let points = 100;
vi.mock("@/lib/points/context", () => ({
  usePoints: () => ({ points, spendPoints: vi.fn() }),
}));

const TODAY = "2026-06-15";
const giveGift = vi.fn();

function mock(overrides: Partial<MeadowmereContextType> = {}) {
  vi.mocked(useMeadowmere).mockReturnValue(
    makeMeadowmereContext({ giveGift, ...overrides }),
  );
}

// jsdom implements none of the pointer-capture API that Radix Select drives
// its trigger with. Plain assignments (not vi.fn) so afterEach's
// restoreAllMocks can't strip them between tests.
beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
});

beforeEach(() => {
  vi.clearAllMocks();
  points = 100;
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("friendship", () => {
  it("counts the bar, the number beside it and the meter out of one total", () => {
    mock({
      state: makeMeadowmereState({
        neighbours: { marigold: { friendship: 25 } },
      }),
    });
    render(<NeighbourCard neighbourId="marigold" />);
    const meter = screen.getByRole("meter");

    expect(screen.getByText("Acquaintance")).toBeInTheDocument();
    // Not "25/40": the bar runs to a hundred, so the number beside it has to.
    expect(screen.getByText("25/100")).toBeInTheDocument();
    expect(meter).toHaveAttribute("aria-valuenow", "25");
    expect(meter).toHaveAttribute("aria-valuemax", "100");
    expect(meter.firstElementChild).toHaveStyle({ width: "25%" });
  });

  it("says how far the next tier is, in words rather than a second fraction", () => {
    mock({
      state: makeMeadowmereState({
        neighbours: { marigold: { friendship: 25 } },
      }),
    });
    render(<NeighbourCard neighbourId="marigold" />);

    expect(screen.getByText("15 more to Friend")).toBeInTheDocument();
  });

  it("has nothing left to reach for at the top tier", () => {
    mock({
      state: makeMeadowmereState({
        neighbours: { marigold: { friendship: 90 } },
      }),
    });
    render(<NeighbourCard neighbourId="marigold" />);

    expect(screen.getByText("Dear Friend")).toBeInTheDocument();
    expect(screen.getByText("90/100")).toBeInTheDocument();
    expect(screen.queryByText(/more to/)).not.toBeInTheDocument();
  });

  it("keeps a neighbour's favourites to be found rather than listed", () => {
    mock();
    render(<NeighbourCard neighbourId="marigold" />);
    expect(screen.queryByText(/Wild Honey/)).not.toBeInTheDocument();
  });
});

describe("gifting", () => {
  it("cannot gift with an empty larder", () => {
    mock();
    render(<NeighbourCard neighbourId="marigold" />);

    expect(screen.getByRole("button", { name: "Give gift" })).toBeDisabled();
    expect(
      screen.getByText(
        "Nothing to give yet — harvest or forage something first.",
      ),
    ).toBeInTheDocument();
  });

  it("gives a chosen item", async () => {
    mock({
      state: makeMeadowmereState({ inventory: { "wild-honey": 2 } }),
    });
    render(<NeighbourCard neighbourId="marigold" />);

    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(screen.getByRole("option", { name: /Wild Honey/ }));
    await userEvent.click(screen.getByRole("button", { name: "Give gift" }));

    expect(giveGift).toHaveBeenCalledWith("marigold", "wild-honey");
  });

  it("blocks a second gift the same day", () => {
    mock({
      state: makeMeadowmereState({
        inventory: { "wild-honey": 2 },
        neighbours: { marigold: { friendship: 10, lastGiftDate: TODAY } },
      }),
    });
    render(<NeighbourCard neighbourId="marigold" />);

    expect(screen.getByRole("button", { name: "Give gift" })).toBeDisabled();
    expect(
      screen.getByText("You’ve already given Marigold something today."),
    ).toBeInTheDocument();
  });

  it("reports a liked gift and a new tier with the right article", () => {
    mock({
      notice: {
        kind: "gift",
        neighbourId: "marigold",
        itemId: "wild-honey",
        liked: true,
        friendshipGained: 12,
        newTierName: "Acquaintance",
      },
    });
    render(<NeighbourCard neighbourId="marigold" />);

    expect(
      screen.getByText(
        "Marigold loved the wild honey (+12 friendship) — now an Acquaintance!",
      ),
    ).toBeInTheDocument();
  });

  it("uses 'a' for a consonant tier name", () => {
    mock({
      notice: {
        kind: "gift",
        neighbourId: "marigold",
        itemId: "pumpkin",
        liked: false,
        friendshipGained: 4,
        newTierName: "Friend",
      },
    });
    render(<NeighbourCard neighbourId="marigold" />);

    expect(
      screen.getByText(
        "Marigold accepted the pumpkin (+4 friendship) — now a Friend!",
      ),
    ).toBeInTheDocument();
  });

  it("shows no reaction for a gift to a different neighbour", () => {
    mock({
      notice: {
        kind: "gift",
        neighbourId: "bram",
        itemId: "acorn",
        liked: true,
        friendshipGained: 12,
        newTierName: null,
      },
    });
    render(<NeighbourCard neighbourId="marigold" />);

    expect(screen.queryByText(/Marigold loved/)).not.toBeInTheDocument();
  });
});

describe("the meter answering a gift", () => {
  /** The sweep is the only span inside the track; the fill is a div. */
  const sweep = () => screen.getByRole("meter").querySelector("span");

  it("passes a light along the bar when the gift lands", () => {
    mock({
      notice: {
        kind: "gift",
        neighbourId: "marigold",
        itemId: "wild-honey",
        liked: true,
        friendshipGained: 12,
        newTierName: null,
      },
    });
    render(<NeighbourCard neighbourId="marigold" />);

    expect(sweep()).toBeInTheDocument();
    expect(sweep()).toHaveAttribute("aria-hidden", "true");
  });

  it("leaves the bar alone when nothing has just happened", () => {
    mock();
    render(<NeighbourCard neighbourId="marigold" />);

    expect(sweep()).not.toBeInTheDocument();
  });

  it("leaves the bar alone for a gift that earned nothing", () => {
    // A neighbour already at the top still likes the gift, but the bar did not
    // move — passing a light along it would be claiming otherwise.
    mock({
      state: makeMeadowmereState({
        neighbours: { marigold: { friendship: 100 } },
      }),
      notice: {
        kind: "gift",
        neighbourId: "marigold",
        itemId: "wild-honey",
        liked: true,
        friendshipGained: 0,
        newTierName: null,
      },
    });
    render(<NeighbourCard neighbourId="marigold" />);

    expect(sweep()).not.toBeInTheDocument();
    // The thank-you still lands; it just doesn't promise a number.
    expect(
      screen.getByText("Marigold loved the wild honey"),
    ).toBeInTheDocument();
  });

  it("leaves the bar alone for a gift given to someone else", () => {
    mock({
      notice: {
        kind: "gift",
        neighbourId: "bram",
        itemId: "acorn",
        liked: true,
        friendshipGained: 12,
        newTierName: null,
      },
    });
    render(<NeighbourCard neighbourId="marigold" />);

    expect(sweep()).not.toBeInTheDocument();
  });
});

describe("focus after giving", () => {
  it("makes the reaction focusable so focus isn't lost when the button disables", async () => {
    mock({
      state: makeMeadowmereState({ inventory: { acorn: 1 } }),
      notice: {
        kind: "gift",
        neighbourId: "bram",
        itemId: "acorn",
        liked: true,
        friendshipGained: 12,
        newTierName: null,
      },
    });
    render(<NeighbourCard neighbourId="bram" />);

    expect(screen.getByText(/loved the acorn/)).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });

  it("marks the reaction as arriving without taking it out of the tree", () => {
    mock({
      state: makeMeadowmereState({ inventory: { acorn: 1 } }),
      notice: {
        kind: "gift",
        neighbourId: "bram",
        itemId: "acorn",
        liked: true,
        friendshipGained: 12,
        newTierName: null,
      },
    });
    const { rerender } = render(<NeighbourCard neighbourId="bram" />);
    const reaction = screen.getByText(/loved the acorn/);

    expect(reaction).toHaveAttribute("data-shown", "true");

    // The live region has to survive the notice being cleared: an element that
    // unmounts announces nothing the next time round.
    mock({ state: makeMeadowmereState({ inventory: { acorn: 1 } }) });
    rerender(<NeighbourCard neighbourId="bram" />);

    expect(reaction).toBeInTheDocument();
    expect(reaction).not.toHaveAttribute("data-shown");
  });
});

describe("gift hints", () => {
  async function openHints() {
    await userEvent.click(screen.getByRole("button", { name: "Hints" }));
  }

  it("gives a nudge towards what the neighbour might like", async () => {
    mock();
    render(<NeighbourCard neighbourId="marigold" />);
    await openHints();

    expect(
      screen.getByText("Anything for her bees, her wheel or her loom."),
    ).toBeInTheDocument();
  });

  it("says nothing has been tried before the first gift", async () => {
    mock();
    render(<NeighbourCard neighbourId="marigold" />);
    await openHints();

    expect(screen.getByText("0 of 7 favourites found")).toBeInTheDocument();
    expect(screen.getByText("No gifts tried yet.")).toBeInTheDocument();
  });

  it("lists the favourites found and the gifts that weren't", async () => {
    mock({
      state: makeMeadowmereState({
        neighbours: {
          marigold: {
            friendship: 10,
            giftedItemIds: ["wild-honey", "pumpkin", "reed", "acorn"],
          },
        },
      }),
    });
    render(<NeighbourCard neighbourId="marigold" />);
    await openHints();

    expect(screen.getByText("2 of 7 favourites found")).toBeInTheDocument();
    expect(
      screen.getByText("Favourites: Reed, Wild Honey"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Not favourites: Pumpkin, Acorn"),
    ).toBeInTheDocument();
    expect(screen.queryByText("No gifts tried yet.")).not.toBeInTheDocument();
  });
});

describe("another gift today", () => {
  const extraButton = () =>
    screen.queryByRole("button", { name: /another gift today/i });
  const gifted = () =>
    makeMeadowmereState({
      inventory: { "parsnip-root": 1 },
      neighbours: { bram: { friendship: 5, lastGiftDate: TODAY } },
    });

  it("isn't offered before the day's gift", () => {
    mock({ state: makeMeadowmereState({ inventory: { "parsnip-root": 1 } }) });
    render(<NeighbourCard neighbourId="bram" />);
    expect(extraButton()).not.toBeInTheDocument();
  });

  it("is bought for the neighbour once they've had today's gift", async () => {
    const buyExtraGift = vi.fn();
    mock({ buyExtraGift, state: gifted() });
    render(<NeighbourCard neighbourId="bram" />);

    expect(extraButton()).toHaveAccessibleName(
      `Give Bram another gift today for ${EXTRA_GIFT_COST} points`,
    );
    await userEvent.click(
      screen.getByRole("button", { name: /another gift today/i }),
    );
    expect(buyExtraGift).toHaveBeenCalledWith("bram");
  });

  it("can't be bought without the points", () => {
    points = EXTRA_GIFT_COST - 1;
    mock({ state: gifted() });
    render(<NeighbourCard neighbourId="bram" />);
    expect(extraButton()).toBeDisabled();
  });
});
