import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, type Mock, test, vi } from "vitest";
import { getNextDay, getTodayDateString } from "@/lib/date";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import { usePoints } from "@/lib/points/context";
import { EnergyCapacityModal } from "./EnergyCapacityModal";

// Mock dependencies
vi.mock("@/lib/energy-planner/context");
vi.mock("@/lib/points/context");

// Tested on its own, and it needs the wellness check too
vi.mock("../TipCard", () => ({ TipCard: () => null }));

vi.mock("../EnergyTypeManager", () => ({
  EnergyTypeManagerModal: ({ onClose }: { onClose: () => void }) => (
    <div data-testid="energy-type-manager">
      Manager UI
      <button data-testid="close-manager-btn" onClick={onClose} type="button">
        Close Manager
      </button>
    </div>
  ),
}));

describe("EnergyCapacityModal", () => {
  const mockSetDailyCapacity = vi.fn();
  const mockRecordCapacityReading = vi.fn();
  const mockAwardPoints = vi.fn();
  const tomorrow = () => getNextDay(getTodayDateString());

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    (useEnergyPlanner as unknown as Mock).mockReturnValue({
      energyTypes: [
        { id: "physical", label: "Physical", color: "#6366f1" },
        { id: "social", label: "Social", color: "#10b981" },
        { id: "executive", label: "Executive", color: "#f59e0b" },
      ],
      dailyCapacity: { physical: 50, social: 50, executive: 50 },
      setDailyCapacity: mockSetDailyCapacity,
      capacityReadings: [],
      recordCapacityReading: mockRecordCapacityReading,
      currentDate: getTodayDateString(),
    });
    (usePoints as unknown as Mock).mockReturnValue({
      awardPoints: mockAwardPoints,
    });
  });

  test("asks for a provisional starting pace on today's first reading", () => {
    render(<EnergyCapacityModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText("Starting pace")).toBeInTheDocument();
    expect(screen.getByText(/not a forecast/)).toBeInTheDocument();
    expect(
      screen.getByText(/Low is fine; you can recheck later/),
    ).toBeInTheDocument();
    expect(screen.getByText("Physical")).toBeInTheDocument();
    expect(screen.getByText("Social")).toBeInTheDocument();
    expect(screen.getByText("Executive")).toBeInTheDocument();
    expect(screen.queryByText("What changed it?")).not.toBeInTheDocument();
  });

  test("starts a fresh day's sliders at 0, and says why", () => {
    (useEnergyPlanner as unknown as Mock).mockReturnValue({
      ...(useEnergyPlanner as unknown as Mock)(),
      dailyCapacity: {},
    });
    render(<EnergyCapacityModal isOpen={true} onClose={vi.fn()} />);

    for (const slider of screen.getAllByRole("slider")) {
      expect(slider).toHaveValue("0");
    }
    expect(
      screen.getByText(/not nudged towards a higher number/),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Change where they start" }),
    ).toHaveAttribute("href", "/energy-planner/settings");
  });

  test("starts a fresh day's sliders where Settings says", () => {
    localStorage.setItem("energy-planner-slider-start", "50");
    (useEnergyPlanner as unknown as Mock).mockReturnValue({
      ...(useEnergyPlanner as unknown as Mock)(),
      dailyCapacity: {},
    });
    render(<EnergyCapacityModal isOpen={true} onClose={vi.fn()} />);

    for (const slider of screen.getAllByRole("slider")) {
      expect(slider).toHaveValue("50");
    }
    expect(screen.getByText(/sliders start at 50 spoons/)).toBeVisible();
  });

  test("does not render when closed", () => {
    render(<EnergyCapacityModal isOpen={false} onClose={vi.fn()} />);
    expect(screen.queryByText("Starting pace")).not.toBeInTheDocument();
  });

  test("saves the sliders as a reading only on Save", () => {
    const onClose = vi.fn();
    render(<EnergyCapacityModal isOpen={true} onClose={onClose} />);
    const sliders = screen.getAllByRole("slider");
    expect(sliders).toHaveLength(3);

    fireEvent.change(sliders[0], { target: { value: "80" } });
    fireEvent.change(sliders[1], { target: { value: "0" } });
    expect(mockRecordCapacityReading).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("Save starting pace"));
    expect(mockRecordCapacityReading).toHaveBeenCalledWith(
      { physical: 80, social: 0, executive: 50 },
      [],
    );
    expect(mockSetDailyCapacity).not.toHaveBeenCalled();
    expect(mockAwardPoints).toHaveBeenCalledWith(
      3,
      expect.any(Object),
      "for checking in on your energy",
    );
    expect(onClose).toHaveBeenCalled();
  });

  test("offers signal questions for each preset type", () => {
    render(<EnergyCapacityModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getAllByText("Not sure? Notice signals")).toHaveLength(3);
    expect(
      screen.getByText("Can I choose between two options?"),
    ).toBeInTheDocument();
    expect(screen.getByText("Hearing a critic?")).toBeInTheDocument();
  });

  test("a later reading today is a recheck that records what changed", () => {
    (useEnergyPlanner as unknown as Mock).mockReturnValue({
      energyTypes: [{ id: "physical", label: "Physical", color: "#6366f1" }],
      dailyCapacity: { physical: 20 },
      setDailyCapacity: mockSetDailyCapacity,
      capacityReadings: [
        { id: "r1", at: "2026-12-02T08:05:00", capacity: { physical: 20 } },
      ],
      recordCapacityReading: mockRecordCapacityReading,
      currentDate: getTodayDateString(),
    });
    render(<EnergyCapacityModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText("Recheck your energy")).toBeInTheDocument();
    expect(screen.getByText(/since 8:05/)).toBeInTheDocument();
    expect(screen.getByText(/not your worth/)).toBeInTheDocument();

    fireEvent.change(screen.getByRole("slider"), { target: { value: "45" } });
    expect(screen.getByText(/was 20 ·/)).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Coffee or food"));
    fireEvent.click(screen.getByLabelText("Moved around"));
    fireEvent.click(screen.getByLabelText("Moved around"));
    fireEvent.click(screen.getByText("Save recheck"));
    expect(mockRecordCapacityReading).toHaveBeenCalledWith({ physical: 45 }, [
      "Coffee or food",
    ]);
  });

  test("opens and closes EnergyTypeManagerModal when Manage Energy Types button clicked", () => {
    render(<EnergyCapacityModal isOpen={true} onClose={vi.fn()} />);

    // Open it
    fireEvent.click(screen.getByText("Manage Energy Types"));
    expect(screen.getByTestId("energy-type-manager")).toBeInTheDocument();

    // Close it
    fireEvent.click(screen.getByTestId("close-manager-btn"));
    expect(screen.queryByTestId("energy-type-manager")).not.toBeInTheDocument();
  });

  test("handles missing capacity value gracefully", () => {
    (useEnergyPlanner as unknown as Mock).mockReturnValue({
      energyTypes: [{ id: "missing", label: "Missing", color: "#cccccc" }],
      dailyCapacity: {}, // "missing" is undefined
      setDailyCapacity: mockSetDailyCapacity,
      capacityReadings: [],
      recordCapacityReading: mockRecordCapacityReading,
      currentDate: tomorrow(),
    });

    render(<EnergyCapacityModal isOpen={true} onClose={vi.fn()} />);
    const slider = screen.getByRole("slider");
    expect(slider).toHaveValue("0");
    expect(screen.queryByText("Not sure? Notice signals")).toBeNull();

    fireEvent.change(slider, { target: { value: "30" } });
    fireEvent.change(slider, { target: { value: "abc" } });
    fireEvent.change(slider, { target: { value: "30" } });
    fireEvent.click(screen.getByText("Save"));
    expect(mockSetDailyCapacity).toHaveBeenCalledWith({ missing: 30 });
    expect(mockRecordCapacityReading).not.toHaveBeenCalled();
  });

  test("renders alternative description for future dates", () => {
    (useEnergyPlanner as unknown as Mock).mockReturnValue({
      energyTypes: [],
      dailyCapacity: {},
      setDailyCapacity: mockSetDailyCapacity,
      capacityReadings: [],
      recordCapacityReading: mockRecordCapacityReading,
      currentDate: tomorrow(),
    });
    render(<EnergyCapacityModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText("Daily Energy Capacity")).toBeInTheDocument();
    expect(screen.getByText(/Capacity for/)).toBeInTheDocument();
  });
});
