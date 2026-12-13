import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import { PlannerSettings } from ".";

vi.mock("@/lib/energy-planner/context");
vi.mock("../DriveBackup", () => ({ DriveBackup: () => <div>Backup</div> }));
vi.mock("../EnergyTypeManager", () => ({
  EnergyTypeManagerModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div>Energy types dialog</div> : null,
}));
vi.mock("../ZoneManagerModal", () => ({
  ZoneManagerModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div>Zones dialog</div> : null,
}));
vi.mock("../WellnessConfigModal", () => ({
  WellnessConfigModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div>Check-ins dialog</div> : null,
}));

const setHardToStartSettings = vi.fn();

describe("PlannerSettings", () => {
  beforeEach(() => {
    localStorage.clear();
    (useEnergyPlanner as unknown as Mock).mockReturnValue({
      energyTypes: [
        { id: "physical", label: "Physical", color: "#14b8a6" },
        { id: "social", label: "Social", color: "#f43f5e" },
      ],
      zones: [
        { id: "morning", name: "Morning", order: 0 },
        { id: "evening", name: "Evening", order: 1 },
      ],
      hardToStartSettings: { windowDays: 60, threshold: 7 },
      setHardToStartSettings,
    });
  });

  it("lists the energy types and zones in use", () => {
    render(<PlannerSettings />);
    expect(screen.getByText("Physical")).toBeVisible();
    expect(screen.getByText("Social")).toBeVisible();
    expect(screen.getByText("Morning, Evening")).toBeVisible();
  });

  it.each([
    ["Edit energy types", "Energy types dialog"],
    ["Edit zones", "Zones dialog"],
    ["Edit check-ins", "Check-ins dialog"],
  ])("%s opens its dialog", (button, dialog) => {
    render(<PlannerSettings />);
    fireEvent.click(screen.getByRole("button", { name: button }));
    expect(screen.getByText(dialog)).toBeVisible();
  });

  it("keeps the sliders' starting point", () => {
    render(<PlannerSettings />);
    const select = screen.getByLabelText("Where the sliders start");
    expect(select).toHaveValue("0");

    fireEvent.change(select, { target: { value: "25" } });

    expect(select).toHaveValue("25");
    expect(localStorage.getItem("energy-planner-slider-start")).toBe("25");
  });

  it("switches the jot box focus off and on", () => {
    render(<PlannerSettings />);
    const toggle = screen.getByRole("switch", {
      name: "Focus the jot box when the app opens",
    });
    expect(toggle).toBeChecked();

    fireEvent.click(toggle);

    expect(toggle).not.toBeChecked();
    expect(localStorage.getItem("energy-planner-jot-autofocus")).toBe("off");
  });
});
