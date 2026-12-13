import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import {
  DEFAULT_ENERGY_TYPES,
  DEFAULT_ZONES,
} from "@/lib/energy-planner/schema";
import { PlannerIntro } from ".";

vi.mock("@/lib/energy-planner/context");

const onFinish = vi.fn();

describe("PlannerIntro", () => {
  beforeEach(() => {
    onFinish.mockClear();
    (useEnergyPlanner as unknown as Mock).mockReturnValue({
      energyTypes: DEFAULT_ENERGY_TYPES,
      zones: [{ ...DEFAULT_ZONES[0], description: "Slow start" }],
    });
  });

  it("steps through the screens and back", () => {
    render(<PlannerIntro isOpen onFinish={onFinish} />);
    expect(
      screen.getByRole("dialog", {
        name: "Your energy is limited",
      }),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      screen.getByRole("dialog", { name: "Your kinds of energy" }),
    ).toBeVisible();
    expect(screen.getByText("Executive")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Change my energy types" }),
    ).toHaveAttribute("href", "/energy-planner/settings");

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Slow start")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(
      screen.getByRole("dialog", { name: "Your kinds of energy" }),
    ).toBeVisible();
  });

  it("finishes on the last screen", () => {
    render(<PlannerIntro isOpen onFinish={onFinish} />);
    for (let i = 0; i < 4; i++) {
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
    }
    expect(screen.queryByRole("button", { name: "Skip intro" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Let's check in" }));
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it("can be skipped", () => {
    render(<PlannerIntro isOpen onFinish={onFinish} />);
    fireEvent.click(screen.getByRole("button", { name: "Skip intro" }));
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it("counts following a change link as seen", () => {
    render(<PlannerIntro isOpen onFinish={onFinish} />);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(
      screen.getByRole("link", { name: "Change my energy types" }),
    );
    expect(onFinish).toHaveBeenCalledOnce();
  });
});
