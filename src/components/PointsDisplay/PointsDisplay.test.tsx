import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PointsProvider, usePoints } from "@/lib/points/context";
import { recordRestart } from "@/lib/points/prestige";
import { setPointsToastEnabled } from "@/lib/points/toastPreference";
import { PointsDisplay } from "./PointsDisplay";

vi.mock("@/lib/points/sounds", () => ({
  playCollectSound: vi.fn(),
  playLandSound: vi.fn(),
  playBigWinSound: vi.fn(),
  BIG_WIN_POINTS: 10,
}));

function AwardButton({ amount }: { amount: number }) {
  const { awardPoints } = usePoints();
  return (
    <button onClick={() => awardPoints(amount, new DOMRect())} type="button">
      Award
    </button>
  );
}

describe("PointsDisplay", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.removeItem("energy-planner-points");
  });

  it("shows the initial points count of zero", async () => {
    render(
      <PointsProvider>
        <PointsDisplay />
      </PointsProvider>,
    );
    await waitFor(() => expect(screen.getByText("0")).toBeInTheDocument());
  });

  it("has the data-points-display attribute for particle targeting", async () => {
    render(
      <PointsProvider>
        <PointsDisplay />
      </PointsProvider>,
    );
    await waitFor(() =>
      expect(
        document.querySelector("[data-points-display]"),
      ).toBeInTheDocument(),
    );
  });

  it("calls animate on the wrapper when points increase", async () => {
    // Use reduced motion so points update synchronously without particles
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));

    const animateMock = vi
      .spyOn(Element.prototype, "animate")
      .mockReturnValue({} as Animation);

    render(
      <PointsProvider>
        <PointsDisplay />
        <AwardButton amount={5} />
      </PointsProvider>,
    );

    await act(async () => {
      screen.getByText("Award").click();
    });

    await waitFor(() => expect(animateMock).toHaveBeenCalled());

    animateMock.mockRestore();
  });
});

describe("PointsDisplay multiplier", () => {
  afterEach(() => {
    localStorage.removeItem("points-prestige");
  });

  it("stays out of the way before any restart", () => {
    render(
      <PointsProvider>
        <PointsDisplay />
      </PointsProvider>,
    );
    expect(screen.queryByText(/^×/)).not.toBeInTheDocument();
  });

  it("shows the multiplier once a game has been restarted", () => {
    recordRestart("meadowmere", 52);
    render(
      <PointsProvider>
        <PointsDisplay />
      </PointsProvider>,
    );
    expect(screen.getByText("×1.52")).toBeVisible();
  });
});

describe("PointsDisplay explainer", () => {
  afterEach(() => {
    localStorage.removeItem("points-toast");
    localStorage.removeItem("points-prestige");
    cleanup();
    setPointsToastEnabled(true);
  });

  it("reads as a number of points to screen readers", async () => {
    render(
      <PointsProvider>
        <PointsDisplay />
      </PointsProvider>,
    );
    expect(
      await screen.findByRole("button", { name: "0 points" }),
    ).toBeInTheDocument();
  });

  it("lists what earns points, with the numbers", async () => {
    const user = userEvent.setup();
    render(
      <PointsProvider>
        <PointsDisplay />
      </PointsProvider>,
    );
    const trigger = screen.getByRole("button", { name: "0 points" });
    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/spend them in/i)).toBeVisible();
    expect(screen.getByText("Finish an activity")).toBeVisible();
    expect(screen.getByText("3 + its energy")).toBeVisible();
    expect(
      screen.getByText("Add a new activity").nextSibling,
    ).toHaveTextContent("5");
    expect(screen.queryByText(/restarting a game/i)).not.toBeInTheDocument();
  });

  it("explains the restart bonus once there is one", async () => {
    const user = userEvent.setup();
    recordRestart("glade", 50);
    render(
      <PointsProvider>
        <PointsDisplay />
      </PointsProvider>,
    );
    await user.click(
      screen.getByRole("button", { name: "0 points, restart bonus ×1.5" }),
    );
    expect(screen.getByText(/multiplied by ×1.5/)).toBeVisible();
  });

  it("switches the points note off and on", async () => {
    const user = userEvent.setup();
    render(
      <PointsProvider>
        <PointsDisplay />
      </PointsProvider>,
    );
    await user.click(screen.getByRole("button", { name: "0 points" }));
    const toggle = screen.getByRole("checkbox", {
      name: "Show a note each time you earn points",
    });
    expect(toggle).toBeChecked();

    await user.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(localStorage.getItem("points-toast")).toBe("off");

    await user.click(toggle);
    expect(localStorage.getItem("points-toast")).toBe("on");
  });
});
