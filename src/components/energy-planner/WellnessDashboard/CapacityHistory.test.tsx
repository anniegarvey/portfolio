import { act, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { storeDayPlan } from "@/lib/energy-planner/storage";
import { CapacityHistory } from "./CapacityHistory";

vi.mock("@/lib/energy-planner/storage");

const at = (date: string, time: string) =>
  new Date(`${date}T${time}:00`).toISOString();

describe("CapacityHistory", () => {
  beforeEach(async () => {
    const storageMock = await import("@/lib/energy-planner/storage");
    (storageMock as unknown as { __reset: () => void }).__reset();
  });

  it("shows nothing when no day has readings", async () => {
    await storeDayPlan("2026-12-01", {
      date: "2026-12-01",
      plannedInstances: [],
      dailyCapacity: { physical: 50 },
    });
    const { container } = render(<CapacityHistory />);
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it("compares each day's starting pace with its latest reading", async () => {
    await storeDayPlan("2026-12-01", {
      date: "2026-12-01",
      plannedInstances: [],
      dailyCapacity: { physical: 50 },
      capacityReadings: [
        {
          id: "a",
          at: at("2026-12-01", "08:05"),
          capacity: { physical: 20, social: 30 },
        },
        {
          id: "b",
          at: at("2026-12-01", "10:00"),
          capacity: { physical: 50, social: 30 },
          changedBy: ["Coffee or food"],
        },
      ],
    });
    await storeDayPlan("2026-12-02", {
      date: "2026-12-02",
      plannedInstances: [],
      dailyCapacity: { physical: 40 },
      capacityReadings: [
        { id: "c", at: at("2026-12-02", "08:30"), capacity: { physical: 40 } },
      ],
    });

    render(<CapacityHistory />);

    expect(
      await screen.findByRole("heading", { name: "Energy readings" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/On 1 of 1 rechecked day, some energy rose/),
    ).toBeInTheDocument();

    const [newest, older] = screen.getAllByRole("article");
    expect(newest).toHaveTextContent("Wednesday 2 December");
    expect(newest).toHaveTextContent("40%");
    expect(older).toHaveTextContent("20% → 50%");
    expect(older).toHaveTextContent("+30");
    expect(older).not.toHaveTextContent("30% → 30%");
    expect(
      within(older).getByRole("list", { name: "What changed it" }),
    ).toHaveTextContent("Coffee or food");
  });

  it("invites a recheck when no day has one yet", async () => {
    await storeDayPlan("2026-12-02", {
      date: "2026-12-02",
      plannedInstances: [],
      dailyCapacity: { physical: 40 },
      capacityReadings: [
        { id: "c", at: at("2026-12-02", "08:30"), capacity: { physical: 40 } },
      ],
    });
    render(<CapacityHistory />);
    expect(
      await screen.findByText(/Recheck later in the day/),
    ).toBeInTheDocument();
  });
});
