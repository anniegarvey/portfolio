import { act, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PointsProvider, usePoints } from "./context";
import { playBigWinSound, playLandSound } from "./sounds";

vi.mock("./sounds", () => ({
  playCollectSound: vi.fn(),
  playLandSound: vi.fn(),
  playBigWinSound: vi.fn(),
  BIG_WIN_POINTS: 10,
}));

function PointsReadout() {
  const { points } = usePoints();
  return <div data-testid="points">{points}</div>;
}

function AwardButton({ amount }: { amount: number }) {
  const { awardPoints } = usePoints();
  return (
    <button onClick={() => awardPoints(amount, new DOMRect())} type="button">
      Award
    </button>
  );
}

function SpendButton({ amount }: { amount: number }) {
  const { spendPoints } = usePoints();
  return (
    <button
      data-testid={`spend-${amount}`}
      onClick={() => spendPoints(amount)}
      type="button"
    >
      Spend
    </button>
  );
}

describe("PointsProvider", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.removeItem("energy-planner-points");
    localStorage.removeItem("energy-planner-last-active-date");
  });

  it("provides initial zero points", async () => {
    render(
      <PointsProvider>
        <PointsReadout />
      </PointsProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("points")).toHaveTextContent("0"),
    );
  });

  it("restores persisted points from localStorage on mount", async () => {
    localStorage.setItem("energy-planner-points", "42");

    render(
      <PointsProvider>
        <PointsReadout />
      </PointsProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("points")).toHaveTextContent("42"),
    );
  });

  it("awards points immediately when prefers-reduced-motion is set", async () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));

    render(
      <PointsProvider>
        <PointsReadout />
        <AwardButton amount={10} />
      </PointsProvider>,
    );

    await act(async () => {
      screen.getByText("Award").click();
    });

    await waitFor(() =>
      expect(screen.getByTestId("points")).toHaveTextContent("10"),
    );
    expect(localStorage.getItem("energy-planner-points")).toBe("10");
  });

  it("completes particles and increments points after timers fire", async () => {
    vi.useFakeTimers();

    render(
      <PointsProvider>
        <PointsReadout />
        <AwardButton amount={5} />
      </PointsProvider>,
    );

    await act(async () => {
      screen.getByText("Award").click();
    });

    // Advance past the fall (380ms) + stagger for 5 particles (120ms) + swoop (640ms)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(380 + 120 + 640 + 100);
    });

    vi.useRealTimers();

    await waitFor(() =>
      expect(screen.getByTestId("points")).toHaveTextContent("5"),
    );
  });
});

describe("PointsProvider in StrictMode", () => {
  afterEach(() => {
    localStorage.removeItem("energy-planner-points");
  });

  // Dev mode runs state updaters twice, which used to count each coin twice
  it("counts each landed coin once", async () => {
    vi.useFakeTimers();
    render(
      <StrictMode>
        <PointsProvider>
          <PointsReadout />
          <AwardButton amount={3} />
        </PointsProvider>
      </StrictMode>,
    );

    await act(async () => {
      screen.getByText("Award").click();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(380 + 120 + 640 + 100);
    });
    vi.useRealTimers();

    await waitFor(() =>
      expect(screen.getByTestId("points")).toHaveTextContent("3"),
    );
    expect(localStorage.getItem("energy-planner-points")).toBe("3");
  });
});

describe("spendPoints", () => {
  afterEach(() => {
    localStorage.removeItem("energy-planner-points");
  });

  it("deducts points and persists when sufficient balance", async () => {
    localStorage.setItem("energy-planner-points", "50");

    render(
      <PointsProvider>
        <PointsReadout />
        <SpendButton amount={20} />
      </PointsProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("points")).toHaveTextContent("50"),
    );

    await act(async () => {
      screen.getByTestId("spend-20").click();
    });

    await waitFor(() =>
      expect(screen.getByTestId("points")).toHaveTextContent("30"),
    );
    expect(localStorage.getItem("energy-planner-points")).toBe("30");
  });

  it("does not deduct points when balance is insufficient", async () => {
    localStorage.setItem("energy-planner-points", "10");

    render(
      <PointsProvider>
        <PointsReadout />
        <SpendButton amount={50} />
      </PointsProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("points")).toHaveTextContent("10"),
    );

    await act(async () => {
      screen.getByTestId("spend-50").click();
    });

    // Points should remain unchanged
    expect(screen.getByTestId("points")).toHaveTextContent("10");
    expect(localStorage.getItem("energy-planner-points")).toBe("10");
  });
});

describe("usePoints", () => {
  it("throws when used outside PointsProvider", () => {
    // Suppress React's own error logging for this intentional throw test
    vi.mocked(console.error).mockImplementation(() => {});

    expect(() => render(<PointsReadout />)).toThrow(
      "usePoints must be used within a PointsProvider",
    );
  });
});

describe("PointsProvider restart multiplier", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("multiplies every award by the banked restart bonus", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    localStorage.setItem(
      "points-prestige",
      JSON.stringify({
        meadowmere: { restarts: 1, bonusPercent: 50 },
        glade: { restarts: 0, bonusPercent: 0 },
      }),
    );
    render(
      <PointsProvider>
        <PointsReadout />
        <AwardButton amount={10} />
      </PointsProvider>,
    );

    act(() => screen.getByRole("button", { name: "Award" }).click());
    await waitFor(() =>
      expect(screen.getByTestId("points")).toHaveTextContent("15"),
    );
  });
});

describe("landing sounds", () => {
  beforeEach(() => vi.clearAllMocks());

  afterEach(() => {
    vi.useRealTimers();
    localStorage.removeItem("energy-planner-points");
  });

  async function awardAndLand(amount: number) {
    vi.useFakeTimers();
    render(
      <PointsProvider>
        <AwardButton amount={amount} />
      </PointsProvider>,
    );
    await act(async () => {
      screen.getByText("Award").click();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
  }

  it("climbs a note per coin, and rings a chord after a big reward", async () => {
    await awardAndLand(12);
    expect(playLandSound).toHaveBeenCalledTimes(12);
    expect(playLandSound).toHaveBeenNthCalledWith(1, 0, 12);
    expect(playLandSound).toHaveBeenLastCalledWith(11, 12);
    expect(playBigWinSound).toHaveBeenCalledTimes(1);
  });

  it("leaves the chord out for a small reward", async () => {
    await awardAndLand(6);
    expect(playLandSound).toHaveBeenCalledTimes(6);
    expect(playBigWinSound).not.toHaveBeenCalled();
  });
});
