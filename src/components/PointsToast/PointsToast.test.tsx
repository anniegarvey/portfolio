import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PointsProvider, usePoints } from "@/lib/points/context";
import { recordRestart } from "@/lib/points/prestige";
import {
  INTRO_COUNT_KEY,
  INTRO_TOASTS,
  setPointsToastEnabled,
} from "@/lib/points/toastPreference";
import { PointsToast } from "./PointsToast";

vi.mock("@/lib/points/sounds", () => ({
  playCollectSound: vi.fn(),
  playLandSound: vi.fn(),
  playBigWinSound: vi.fn(),
  BIG_WIN_POINTS: 10,
}));

function AwardButton({ amount, reason }: { amount: number; reason?: string }) {
  const { awardPoints } = usePoints();
  return (
    <button
      onClick={() => awardPoints(amount, new DOMRect(), reason)}
      type="button"
    >
      Award
    </button>
  );
}

function setup(props: { amount: number; reason?: string }) {
  render(
    <PointsProvider>
      <AwardButton {...props} />
      <PointsToast />
    </PointsProvider>,
  );
  return () => act(() => screen.getByText("Award").click());
}

describe("PointsToast", () => {
  beforeEach(() => {
    // Reduced motion: points land straight away, no particles
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    cleanup();
    setPointsToastEnabled(true);
    localStorage.clear();
  });

  it("says how many points were earned and why", () => {
    const award = setup({ amount: 8, reason: 'for finishing "Walk"' });
    award();
    expect(screen.getByRole("status")).toHaveTextContent(
      '+8 points for finishing "Walk"',
    );
  });

  it("explains where points go the first few times only", () => {
    const award = setup({ amount: 3 });
    for (let i = 0; i < INTRO_TOASTS; i++) {
      award();
      expect(screen.getByText(/spend them in bonsai/i)).toBeInTheDocument();
    }
    award();
    expect(screen.queryByText(/spend them in bonsai/i)).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("+3 points");
  });

  it("mentions the restart bonus when there is one", () => {
    recordRestart("glade", 50);
    const award = setup({ amount: 4, reason: "for easing off" });
    award();
    expect(screen.getByRole("status")).toHaveTextContent(
      "+6 points for easing off (with your ×1.5 restart bonus)",
    );
  });

  it("goes away on its own", () => {
    vi.useFakeTimers();
    const award = setup({ amount: 3 });
    award();
    expect(screen.getByText("+3 points")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.queryByText("+3 points")).not.toBeInTheDocument();
  });

  it("can be dismissed", async () => {
    const user = userEvent.setup();
    const award = setup({ amount: 3 });
    award();
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("+3 points")).not.toBeInTheDocument();
  });

  it("stays quiet when switched off", () => {
    setPointsToastEnabled(false);
    const award = setup({ amount: 3 });
    award();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(localStorage.getItem(INTRO_COUNT_KEY)).toBeNull();
  });

  it("doesn't replay the last award when switched back on", () => {
    setPointsToastEnabled(false);
    const award = setup({ amount: 3 });
    award();
    act(() => setPointsToastEnabled(true));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
