import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BurnoutCheckIn, WellnessEntry } from "@/lib/wellness/schema";
import { WellnessCheckDone } from "./WellnessCheckDone";

const burnout: BurnoutCheckIn = {
  enabled: true,
  signs: [],
  amberAt: 5,
  redAt: 11,
  levels: { daily: ["Tea"], weekly: ["Long walk", "Nap"], afterBurnout: [] },
};

const entry = (zone?: "green" | "amber" | "red"): WellnessEntry => ({
  id: "e",
  date: "2024-01-02",
  metrics: [],
  ...(zone ? { burnout: { ticked: [], outOf: 32, zone } } : {}),
});

describe("WellnessCheckDone", () => {
  it("calls onEdit from the Edit button", async () => {
    const onEdit = vi.fn();
    render(<WellnessCheckDone entry={entry()} onEdit={onEdit} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Edit today's check" }),
    );
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it("shows only the badge for a green check-in", () => {
    render(
      <WellnessCheckDone
        burnout={burnout}
        entry={entry("green")}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText("Green")).toBeInTheDocument();
    expect(screen.queryByText(/ideas/)).not.toBeInTheDocument();
  });

  it("reminds of the level 2 ideas after an amber check-in", () => {
    render(
      <WellnessCheckDone
        burnout={burnout}
        entry={entry("amber")}
        onEdit={vi.fn()}
      />,
    );
    expect(
      screen.getByText(/Your level 2 ideas: Long walk, Nap\./),
    ).toBeInTheDocument();
  });

  it("gives the advice alone when the red level has no ideas", () => {
    render(
      <WellnessCheckDone
        burnout={burnout}
        entry={entry("red")}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText(/put rest first/)).toBeInTheDocument();
    expect(screen.queryByText(/Your level/)).not.toBeInTheDocument();
  });
});
