import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  type Mock,
  test,
  vi,
} from "vitest";
import { getTodayDateString } from "@/lib/date";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import type {
  CapacityReading,
  EnergyTypeConfig,
} from "@/lib/energy-planner/schema";
import { EnergyUsageTable } from "./EnergyUsageTable";

vi.mock("@/lib/energy-planner/context");

const TYPES: EnergyTypeConfig[] = [
  { id: "physical", label: "Physical", color: "#14b8a6", isPreset: true },
  { id: "executive", label: "Executive", color: "#f97316", isPreset: true },
];

const at = (time: string) =>
  new Date(`${getTodayDateString()}T${time}:00`).toISOString();

function setup({
  readings = [],
  completed = 0,
  onRecheck,
}: {
  readings?: CapacityReading[];
  completed?: number;
  onRecheck?: () => void;
} = {}) {
  (useEnergyPlanner as unknown as Mock).mockReturnValue({
    capacityReadings: readings,
    currentDate: getTodayDateString(),
    resolvedActivities: Array.from({ length: 2 }, (_, i) => ({
      instance: { id: `i${i}`, completed: i < completed },
    })),
  });
  render(
    <EnergyUsageTable
      dailyCapacity={{ physical: 30, executive: 20 }}
      energyTypes={TYPES}
      onRecheck={onRecheck}
      usage={{ physical: 25, executive: 25 }}
    />,
  );
}

const reading = (id: string, time: string): CapacityReading => ({
  id,
  at: at(time),
  capacity: { physical: 30, executive: 20 },
});

describe("EnergyUsageTable", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(at("09:20")));
  });
  afterEach(() => vi.useRealTimers());

  test("shows planned against felt spoons for each type", () => {
    setup({ readings: [reading("r1", "09:00")] });
    expect(screen.getByText("25 of 30 spoons")).toBeInTheDocument();
    expect(screen.getByText("25 of 20 spoons")).toBeInTheDocument();
  });

  test("a type's icon opens its name, description and spoons", () => {
    setup({ readings: [reading("r1", "09:00")] });
    fireEvent.click(screen.getByRole("button", { name: "About Executive" }));
    const info = screen.getByRole("status");
    expect(info).toHaveTextContent("Executive");
    expect(info).toHaveTextContent(/Planning, deciding/);
    expect(info).toHaveTextContent(
      "25 spoons planned. You felt you had 20 at 9:00, so this is 5 over.",
    );
  });

  test("the key names the last check-in and opens for more", () => {
    setup({ readings: [reading("r1", "09:00"), reading("r2", "09:15")] });
    expect(screen.getByText("Felt at 9:15")).toBeVisible();
    expect(screen.getByText(/whole bar is 100 spoons/)).not.toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /More/ }));
    expect(screen.getByText(/whole bar is 100 spoons/)).toBeVisible();
    expect(
      screen.getByText(
        /the spoons you felt you had at your last check-in, 9:15/,
      ),
    ).toBeVisible();
    // Rechecked, so the starting pace is no longer provisional
    expect(screen.queryByText(/provisional/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Less/ }));
    expect(screen.getByText(/whole bar is 100 spoons/)).not.toBeVisible();
  });

  test("offers a recheck beside the last check-in, or a change without one", () => {
    const onRecheck = vi.fn();
    setup({ readings: [reading("r1", "09:00")], onRecheck });
    fireEvent.click(screen.getByRole("button", { name: "Recheck" }));
    expect(onRecheck).toHaveBeenCalledOnce();
  });

  test("says Change when the day's energy was only set", () => {
    setup({ onRecheck: vi.fn() });
    expect(screen.getByRole("button", { name: "Change" })).toBeVisible();
  });

  test("the opened key says when the recheck comes", () => {
    setup({ readings: [reading("r1", "09:00")] });
    fireEvent.click(screen.getByRole("button", { name: /More/ }));
    expect(screen.getByText(/provisional/)).toHaveTextContent(
      "9:00 was a provisional starting pace. A recheck comes after your first finished activity or at 10:30.",
    );
  });

  test("brings the recheck forward once an activity is done, then drops the line when it's due", () => {
    setup({ readings: [reading("r1", "09:00")], completed: 1 });
    fireEvent.click(screen.getByRole("button", { name: /More/ }));
    expect(screen.getByText(/provisional/)).toHaveTextContent(
      "A recheck comes at 9:30.",
    );
    act(() => {
      vi.advanceTimersByTime(10 * 60_000);
    });
    expect(screen.queryByText(/provisional/)).toBeNull();
  });

  test("without a check-in, says the energy was set for the day", () => {
    setup();
    expect(screen.getByText("Set for today")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /More/ }));
    expect(screen.getByText(/the spoons set for this day/)).toBeVisible();
  });
});
