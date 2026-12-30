import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { getTodayDateString } from "@/lib/date";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import {
  loadHiddenTips,
  loadTipLog,
  TIP_LOG_KEY,
  TIPS,
} from "@/lib/energy-planner/tips";
import { useWellnessCheck } from "@/lib/wellness/context";
import { TipCard } from ".";

vi.mock("@/lib/energy-planner/context");
vi.mock("@/lib/wellness/context");

function returningVisitor() {
  // Yesterday was the first visit, so today is the second
  localStorage.setItem("energy-planner-visit-count", "1");
  localStorage.setItem("energy-planner-last-visit", "2000-01-01");
  // A browser tab on a computer, where the install tip stays away
  localStorage.setItem("energy-planner-install-tip-dismissed", "true");
}

describe("TipCard", () => {
  beforeEach(() => {
    localStorage.clear();
    (useEnergyPlanner as unknown as Mock).mockReturnValue({
      oneOffActivities: [],
      repeatingActivities: [],
      energyTypes: [],
      zones: [],
    });
    (useWellnessCheck as unknown as Mock).mockReturnValue({
      config: {},
      isLoading: false,
    });
  });

  it("waits until the second visit", () => {
    render(<TipCard />);
    expect(screen.queryByRole("note", { name: "Tip" })).toBeNull();
  });

  it("shows one tip with a link to try it", () => {
    returningVisitor();
    render(<TipCard />);
    expect(screen.getByText(TIPS[0].text)).toBeVisible();
    expect(
      screen.getByRole("link", { name: TIPS[0].cta?.label }),
    ).toHaveAttribute("href", TIPS[0].cta?.href);
  });

  it("moves on to the next tip", () => {
    returningVisitor();
    render(<TipCard />);
    fireEvent.click(screen.getByRole("button", { name: "Next tip" }));
    expect(screen.getByText(TIPS[1].text)).toBeVisible();
  });

  it("opens on the same tip all day, and moves on the next day", () => {
    returningVisitor();
    const { unmount } = render(<TipCard />);
    fireEvent.click(screen.getByRole("button", { name: "Next tip" }));
    expect(loadTipLog()).toEqual({
      [TIPS[0].id]: [getTodayDateString()],
      [TIPS[1].id]: [getTodayDateString()],
    });
    unmount();
    const again = render(<TipCard />);
    expect(screen.getByText(TIPS[0].text)).toBeVisible();
    again.unmount();

    localStorage.setItem(
      TIP_LOG_KEY,
      JSON.stringify({ [TIPS[0].id]: ["2000-01-01"] }),
    );
    render(<TipCard />);
    expect(screen.getByText(TIPS[1].text)).toBeVisible();
  });

  it("stops showing a tip when asked, and can undo that", () => {
    returningVisitor();
    render(<TipCard />);
    fireEvent.click(screen.getByRole("button", { name: "Don't show again" }));
    expect(loadHiddenTips()).toEqual([TIPS[0].id]);
    expect(screen.queryByText(TIPS[0].text)).toBeNull();
    expect(screen.getByText(/won't show again/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Next tip" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(loadHiddenTips()).toEqual([]);
    expect(screen.getByText(TIPS[0].text)).toBeVisible();
  });

  it("offers no next tip when only one is due", () => {
    returningVisitor();
    const today = new Date();
    const lately = [2, 1].map((ago) =>
      new Date(today.getTime() - ago * 86_400_000).toISOString().slice(0, 10),
    );
    localStorage.setItem(
      TIP_LOG_KEY,
      JSON.stringify(
        Object.fromEntries(TIPS.slice(1).map((tip) => [tip.id, lately])),
      ),
    );
    const { unmount } = render(<TipCard />);
    expect(screen.getByText(TIPS[0].text)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Next tip" })).toBeNull();
    unmount();

    localStorage.setItem(
      TIP_LOG_KEY,
      JSON.stringify(Object.fromEntries(TIPS.map((tip) => [tip.id, lately]))),
    );
    render(<TipCard />);
    expect(screen.queryByRole("note", { name: "Tip" })).toBeNull();
  });

  it("leaves out tips for what's already set up", () => {
    returningVisitor();
    localStorage.setItem("energy-planner-finished-look", "paint");
    (useWellnessCheck as unknown as Mock).mockReturnValue({
      config: { burnout: { enabled: true } },
      isLoading: false,
    });
    render(<TipCard />);
    const seen: string[] = [];
    for (let i = 0; i < TIPS.length; i++) {
      seen.push(screen.getByRole("note", { name: "Tip" }).textContent ?? "");
      fireEvent.click(screen.getByRole("button", { name: "Next tip" }));
    }
    const all = seen.join();
    expect(all).toContain("Jot ideas");
    expect(all).not.toContain("grow a flower");
    expect(all).not.toContain("burnout check-in");
  });

  it("hides for the rest of the day", () => {
    returningVisitor();
    const { unmount } = render(<TipCard />);
    fireEvent.click(
      screen.getByRole("button", { name: "Hide tips for today" }),
    );
    expect(screen.queryByRole("note", { name: "Tip" })).toBeNull();

    unmount();
    render(<TipCard />);
    expect(screen.queryByRole("note", { name: "Tip" })).toBeNull();
  });

  it("stays off when switched off in settings", () => {
    returningVisitor();
    localStorage.setItem("energy-planner-tips", "off");
    render(<TipCard />);
    expect(screen.queryByRole("note", { name: "Tip" })).toBeNull();
  });

  it("gives way to the install tip on the visits that show it", () => {
    returningVisitor();
    localStorage.setItem("energy-planner-visit-count", "2");
    localStorage.removeItem("energy-planner-install-tip-dismissed");
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
      configurable: true,
    });
    render(<TipCard />);
    expect(screen.queryByRole("note", { name: "Tip" })).toBeNull();
  });
});
