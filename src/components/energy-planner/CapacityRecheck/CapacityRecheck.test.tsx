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
import type { CapacityReading } from "@/lib/energy-planner/schema";
import { usePoints } from "@/lib/points/context";
import { CapacityRecheck } from "./CapacityRecheck";

vi.mock("@/lib/energy-planner/context");
vi.mock("@/lib/points/context");

const recordCapacityReading = vi.fn();
const awardPoints = vi.fn();

function setup({
  readings,
  completed = 0,
  currentDate = getTodayDateString(),
}: {
  readings: CapacityReading[];
  completed?: number;
  currentDate?: string;
}) {
  (useEnergyPlanner as unknown as Mock).mockReturnValue({
    capacityReadings: readings,
    dailyCapacity: { physical: 20 },
    recordCapacityReading,
    currentDate,
    resolvedActivities: Array.from({ length: 2 }, (_, i) => ({
      instance: { id: `i${i}`, completed: i < completed },
    })),
  });
  const onRecheck = vi.fn();
  render(<CapacityRecheck onRecheck={onRecheck} />);
  return onRecheck;
}

describe("CapacityRecheck", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(`${getTodayDateString()}T08:40:00`));
    (usePoints as unknown as Mock).mockReturnValue({ awardPoints });
  });
  afterEach(() => vi.useRealTimers());

  const start = (): CapacityReading => ({
    id: "r1",
    at: new Date(`${getTodayDateString()}T08:05:00`).toISOString(),
    capacity: { physical: 20 },
  });

  test("shows nothing without a starting pace", () => {
    setup({ readings: [] });
    expect(screen.queryByRole("note")).toBeNull();
    expect(screen.queryByText(/provisional/)).toBeNull();
  });

  test("shows nothing on another day", () => {
    setup({ readings: [start()], completed: 1, currentDate: "2020-01-01" });
    expect(screen.queryByRole("note")).toBeNull();
  });

  test("notes the provisional pace, then offers a recheck when the delay ends", () => {
    setup({ readings: [start()] });
    expect(screen.getByText(/provisional/)).toHaveTextContent("9:35");
    expect(screen.queryByRole("note")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(65 * 60_000);
    });
    expect(screen.getByRole("note", { name: "Energy recheck" })).toBeVisible();
  });

  test("waits until half an hour after the starting pace, even once an activity is completed", () => {
    vi.setSystemTime(new Date(`${getTodayDateString()}T08:20:00`));
    setup({ readings: [start()], completed: 1 });
    expect(screen.getByText(/provisional/)).toHaveTextContent(
      "A recheck comes at 8:35.",
    );
    expect(screen.queryByRole("note")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(15 * 60_000);
    });
    expect(screen.getByRole("note", { name: "Energy recheck" })).toBeVisible();
  });

  test("offers a recheck once an activity is completed after the first half hour", () => {
    const onRecheck = setup({ readings: [start()], completed: 1 });
    expect(screen.getByText(/not your worth/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Recheck" }));
    expect(onRecheck).toHaveBeenCalled();
  });

  test("Still the same records the current capacity again", () => {
    setup({ readings: [start()], completed: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Still the same" }));
    expect(recordCapacityReading).toHaveBeenCalledWith({ physical: 20 });
    expect(awardPoints).toHaveBeenCalledWith(
      3,
      expect.any(Object),
      "for checking in on your energy",
    );
  });

  test("goes away after a recheck", () => {
    setup({
      readings: [start(), { ...start(), id: "r2" }],
      completed: 1,
    });
    expect(screen.queryByRole("note")).toBeNull();
    expect(screen.queryByText(/provisional/)).toBeNull();
  });
});
