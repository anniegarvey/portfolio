import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import { PlannerSettings } from ".";

vi.mock("@/lib/energy-planner/context");
vi.mock("../DriveBackup", () => ({ DriveBackup: () => <div>Backup</div> }));
vi.mock("../EnergyTypeManager", () => ({
  EnergyTypeManagerModal: ({
    isOpen,
    onClose,
  }: {
    isOpen: boolean;
    onClose: () => void;
  }) =>
    isOpen ? (
      <div>
        Energy types dialog
        <button onClick={onClose} type="button">
          Close
        </button>
      </div>
    ) : null,
}));
vi.mock("../ZoneManagerModal", () => ({
  ZoneManagerModal: ({
    isOpen,
    onClose,
  }: {
    isOpen: boolean;
    onClose: () => void;
  }) =>
    isOpen ? (
      <div>
        Zones dialog
        <button onClick={onClose} type="button">
          Close
        </button>
      </div>
    ) : null,
}));
vi.mock("../WellnessConfigModal", () => ({
  WellnessConfigModal: ({
    isOpen,
    onClose,
  }: {
    isOpen: boolean;
    onClose: () => void;
  }) =>
    isOpen ? (
      <div>
        Check-ins dialog
        <button onClick={onClose} type="button">
          Close
        </button>
      </div>
    ) : null,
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

  it("says when Drive sync is paused and how to carry on", () => {
    const { unmount } = render(<PlannerSettings />);
    expect(screen.queryByText(/sync is paused/)).not.toBeInTheDocument();
    unmount();

    localStorage.setItem("drive-backup", JSON.stringify({ connected: true }));
    render(<PlannerSettings />);
    expect(screen.getByText(/sync is paused/)).toHaveTextContent(
      "Open Backup and press Sync now",
    );
    localStorage.removeItem("drive-backup");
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

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText(dialog)).not.toBeInTheDocument();
  });

  it("keeps the sliders' starting point", () => {
    render(<PlannerSettings />);
    const select = screen.getByLabelText("Where the sliders start");
    expect(select).toHaveValue("0");

    fireEvent.change(select, { target: { value: "25" } });

    expect(select).toHaveValue("25");
    expect(localStorage.getItem("energy-planner-slider-start")).toBe("25");
  });

  it("keeps how finished activities look", () => {
    render(<PlannerSettings />);
    const select = screen.getByLabelText("When you finish an activity");
    expect(select).toHaveValue("flower");

    fireEvent.change(select, { target: { value: "paint" } });

    expect(select).toHaveValue("paint");
    expect(localStorage.getItem("energy-planner-finished-look")).toBe("paint");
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

    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    expect(localStorage.getItem("energy-planner-jot-autofocus")).toBe("on");
  });

  it("switches the points note off and on", () => {
    render(<PlannerSettings />);
    const toggle = screen.getByRole("switch", {
      name: "Show a note each time you earn points",
    });
    expect(toggle).toBeChecked();

    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(localStorage.getItem("points-toast")).toBe("off");

    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    expect(localStorage.getItem("points-toast")).toBe("on");
  });

  it("switches tips off and on", () => {
    render(<PlannerSettings />);
    const toggle = screen.getByRole("switch", {
      name: "Show tips",
    });
    expect(toggle).toBeChecked();

    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(localStorage.getItem("energy-planner-tips")).toBe("off");

    fireEvent.click(toggle);
    expect(localStorage.getItem("energy-planner-tips")).toBe("on");
  });

  it("brings back hidden tips, even ones already shown twice", () => {
    localStorage.setItem("energy-planner-hidden-tips", '["jot","zones"]');
    localStorage.setItem(
      "energy-planner-tip-log",
      '{"jot":["2026-12-01","2026-12-02"],"points":["2026-12-03"]}',
    );
    render(<PlannerSettings />);
    expect(screen.getByText("You've hidden 2 tips.")).toBeVisible();

    const button = screen.getByRole("button", {
      name: "Bring back hidden tips",
    });
    fireEvent.click(button);
    expect(screen.getByText("You haven't hidden any tips.")).toBeVisible();
    expect(button).toBeDisabled();
    expect(localStorage.getItem("energy-planner-hidden-tips")).toBe("[]");
    expect(localStorage.getItem("energy-planner-tip-log")).toBe(
      '{"points":["2026-12-03"]}',
    );
  });

  it("changes the hard-to-start settings", () => {
    render(<PlannerSettings />);
    expect(screen.getByText("Hard-to-start nudges")).toBeVisible();
    const threshold = screen.getByLabelText("Put off on");
    expect(threshold).toBeVisible();
    fireEvent.change(threshold, { target: { value: "5" } });
    fireEvent.blur(threshold);

    expect(setHardToStartSettings).toHaveBeenCalledWith({
      windowDays: 60,
      threshold: 5,
    });
  });
});
