import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPreviousDay, getTodayDateString } from "@/lib/date";
import type { Activity } from "@/lib/energy-planner/schema";
import { storeActivities, storeDayPlan } from "@/lib/energy-planner/storage";
import { CapacityHistory } from "./CapacityHistory";

vi.mock("@/lib/energy-planner/storage");

const today = getTodayDateString();
const yesterday = getPreviousDay(today);
const at = (date: string, time: string) =>
  new Date(`${date}T${time}:00`).toISOString();

const physicalChart = () =>
  screen.getByRole("group", { name: /^Physical: capacity readings/ });

describe("CapacityHistory", () => {
  beforeEach(async () => {
    const storageMock = await import("@/lib/energy-planner/storage");
    (storageMock as unknown as { __reset: () => void }).__reset();
  });

  it("shows nothing when no day has input", async () => {
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [],
      dailyCapacity: { physical: 0 },
    });
    const { container } = render(<CapacityHistory />);
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it("charts every reading and the energy used, one chart per energy type", async () => {
    await storeActivities([
      {
        id: "a",
        title: "Walk",
        energyCost: { physical: 15 },
      } as unknown as Activity,
    ]);
    await storeDayPlan(yesterday, {
      date: yesterday,
      plannedInstances: [{ id: "i", sourceActivityId: "a", completed: true }],
      dailyCapacity: { physical: 50 },
      capacityReadings: [
        { id: "1", at: at(yesterday, "08:05"), capacity: { physical: 20 } },
        {
          id: "2",
          at: at(yesterday, "10:00"),
          capacity: { physical: 35 },
          changedBy: ["Coffee or food"],
        },
        {
          id: "3",
          at: at(yesterday, "13:00"),
          capacity: { physical: 50 },
          changedBy: ["Rested"],
        },
      ],
    });
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [],
      dailyCapacity: { physical: 40 },
      capacityReadings: [
        { id: "4", at: at(today, "08:30"), capacity: { physical: 40 } },
      ],
    });

    render(<CapacityHistory />);

    expect(
      await screen.findByRole("heading", { name: "Energy readings" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /On 1 of 1 rechecked day in the last 30, some energy rose/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("group", { name: /capacity readings/ }),
    ).toHaveLength(3);

    const chart = physicalChart();
    expect(within(chart).getAllByTestId("history-day")).toHaveLength(2);
    expect(within(chart).getAllByTestId("recheck-tick")).toHaveLength(1);
    expect(
      within(chart).getByRole("button", {
        name: /starting pace 20 at 8:05, recheck 35 at 10:00 \(Coffee or food\), latest 50 at 13:00 \(Rested\), used 15 on done activities/,
      }),
    ).toBeInTheDocument();
  });

  it("names the recheck ticks in the key", async () => {
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [],
      dailyCapacity: { physical: 40 },
      capacityReadings: [
        { id: "4", at: at(today, "08:30"), capacity: { physical: 40 } },
      ],
    });
    render(<CapacityHistory />);
    expect(
      (await screen.findAllByText("Recheck in between")).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("Starting pace").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Latest reading").length).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Used on done activities").length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(/Recheck later in the day/)).toBeInTheDocument();
  });

  it("shows a day's details under the chart when it's tapped", async () => {
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [],
      dailyCapacity: { physical: 40 },
      capacityReadings: [
        { id: "4", at: at(today, "08:30"), capacity: { physical: 40 } },
      ],
    });
    render(<CapacityHistory />);
    await screen.findByRole("heading", { name: "Energy readings" });
    const day = within(physicalChart()).getByRole("button");
    const detail = () =>
      screen.queryByText(/reading 40 at 8:30, used 0/, { selector: "p" });
    expect(detail()).toBeNull();
    fireEvent.click(day);
    expect(detail()).toBeInTheDocument();
  });

  it("shows a day's details from the keyboard too", async () => {
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [],
      dailyCapacity: { physical: 40 },
      capacityReadings: [
        { id: "4", at: at(today, "08:30"), capacity: { physical: 40 } },
      ],
    });
    render(<CapacityHistory />);
    await screen.findByRole("heading", { name: "Energy readings" });
    const day = within(physicalChart()).getByRole("button");
    fireEvent.keyDown(day, { key: "a" });
    expect(screen.queryByText(/reading 40/, { selector: "p" })).toBeNull();
    fireEvent.keyDown(day, { key: "Enter" });
    expect(
      screen.getByText(/reading 40 at 8:30/, { selector: "p" }),
    ).toBeInTheDocument();
  });

  it("tallies the reasons named at rechecks", async () => {
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [],
      dailyCapacity: { physical: 40 },
      capacityReadings: [
        { id: "1", at: at(today, "08:00"), capacity: { physical: 20 } },
        {
          id: "2",
          at: at(today, "10:00"),
          capacity: { physical: 32 },
          changedBy: ["Coffee or food"],
        },
      ],
    });
    render(<CapacityHistory />);
    const table = await screen.findByRole("table");
    const row = within(table).getByRole("row", { name: /Coffee or food/ });
    expect(row).toHaveTextContent("1");
    expect(row).toHaveTextContent("+12");
  });
});
