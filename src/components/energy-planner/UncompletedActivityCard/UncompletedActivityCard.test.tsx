import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { EnergyPlannerProvider } from "../../../lib/energy-planner/context";
import type { Activity } from "../../../lib/energy-planner/schema";
import { PointsProvider } from "../../../lib/points/context";
import { UncompletedActivityCard } from ".";

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <PointsProvider>
      <EnergyPlannerProvider>{children}</EnergyPlannerProvider>
    </PointsProvider>
  );
}

const mockActivity: Activity = {
  id: "test-activity-1",
  title: "Test Uncompleted Activity",
  description: "An activity from yesterday",
  energyCost: { physical: 10, social: 5, executive: 15 },
  factors: {
    initiationDifficulty: 5,
    terminationDifficulty: 3,
    isRestorative: false,
  },
  createdAt: new Date(),
};

describe("UncompletedActivityCard", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders activity title", () => {
    render(
      <Wrapper>
        <UncompletedActivityCard
          activity={mockActivity}
          fromDate="2026-01-13"
          instanceId="instance-test-1"
        />
      </Wrapper>,
    );

    expect(screen.getByText("Test Uncompleted Activity")).toBeInTheDocument();
  });

  it("displays the original date", () => {
    render(
      <Wrapper>
        <UncompletedActivityCard
          activity={mockActivity}
          fromDate="2026-01-13"
          instanceId="instance-test-1"
        />
      </Wrapper>,
    );

    // Match partial date format - locale may vary
    expect(screen.getByText(/from.*January.*13.*2026/)).toBeInTheDocument();
  });

  it("displays energy badges", () => {
    render(
      <Wrapper>
        <UncompletedActivityCard
          activity={mockActivity}
          fromDate="2026-01-13"
          instanceId="instance-test-1"
        />
      </Wrapper>,
    );

    expect(screen.getByTitle("10 Physical")).toHaveTextContent("10 Physical");
    expect(screen.getByTitle("5 Social")).toHaveTextContent("5 Social");
    expect(screen.getByTitle("15 Executive")).toHaveTextContent("15 Executive");
  });

  it("hides unchecked/zero energy types", () => {
    const zeroEnergyActivity: Activity = {
      ...mockActivity,
      energyCost: { physical: 10, social: 0, executive: 0 },
    };

    render(
      <Wrapper>
        <UncompletedActivityCard
          activity={zeroEnergyActivity}
          fromDate="2026-01-13"
          instanceId="instance-test-1"
        />
      </Wrapper>,
    );

    expect(screen.getByTitle("10 Physical")).toBeInTheDocument();
    expect(screen.queryByTitle(/Social/)).not.toBeInTheDocument();
    expect(screen.queryByTitle(/Executive/)).not.toBeInTheDocument();
  });

  it("renders Complete button", () => {
    render(
      <Wrapper>
        <UncompletedActivityCard
          activity={mockActivity}
          fromDate="2026-01-13"
          instanceId="instance-test-1"
        />
      </Wrapper>,
    );

    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
  });

  it("renders Move to Today button", () => {
    render(
      <Wrapper>
        <UncompletedActivityCard
          activity={mockActivity}
          fromDate="2026-01-13"
          instanceId="instance-test-1"
        />
      </Wrapper>,
    );

    expect(screen.getByRole("button", { name: "Today" })).toBeInTheDocument();
  });

  it("renders Unplan button", () => {
    render(
      <Wrapper>
        <UncompletedActivityCard
          activity={mockActivity}
          fromDate="2026-01-13"
          instanceId="instance-test-1"
        />
      </Wrapper>,
    );

    expect(screen.getByRole("button", { name: "Later" })).toBeInTheDocument();
  });

  it("offers Skip instead of Unplan for a missed repeat", () => {
    render(
      <Wrapper>
        <UncompletedActivityCard
          activity={mockActivity}
          carriedOver
          fromDate="2026-01-13"
          instanceId="instance-test-1"
        />
      </Wrapper>,
    );

    expect(screen.getByRole("button", { name: "Skip" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Later" })).toBeNull();
  });

  it("handles Complete button click", async () => {
    const user = userEvent.setup();

    // Setup localStorage with the activity planned for fromDate
    localStorage.setItem(
      "energy_planner_day_plan_2026-01-13",
      JSON.stringify({
        date: "2026-01-13",
        selectedActivityIds: ["test-activity-1"],
        completedActivityIds: [],
        dailyCapacity: { physical: 50, social: 50, executive: 50 },
      }),
    );

    render(
      <Wrapper>
        <UncompletedActivityCard
          activity={mockActivity}
          fromDate="2026-01-13"
          instanceId="instance-test-1"
        />
      </Wrapper>,
    );

    await user.click(screen.getByRole("button", { name: "Done" }));
    // Button should be clickable without errors
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
  });

  it("handles Move to Today button click", async () => {
    const user = userEvent.setup();

    // Setup localStorage with the activity planned for fromDate
    localStorage.setItem(
      "energy_planner_day_plan_2026-01-13",
      JSON.stringify({
        date: "2026-01-13",
        selectedActivityIds: ["test-activity-1"],
        completedActivityIds: [],
        dailyCapacity: { physical: 50, social: 50, executive: 50 },
      }),
    );

    render(
      <Wrapper>
        <UncompletedActivityCard
          activity={mockActivity}
          fromDate="2026-01-13"
          instanceId="instance-test-1"
        />
      </Wrapper>,
    );

    await user.click(screen.getByRole("button", { name: "Today" }));
    // Button should be clickable without errors
    expect(screen.getByRole("button", { name: "Today" })).toBeInTheDocument();
  });

  it("handles Unplan button click", async () => {
    const user = userEvent.setup();

    // Setup localStorage with the activity planned for fromDate
    localStorage.setItem(
      "energy_planner_day_plan_2026-01-13",
      JSON.stringify({
        date: "2026-01-13",
        selectedActivityIds: ["test-activity-1"],
        completedActivityIds: [],
        dailyCapacity: { physical: 50, social: 50, executive: 50 },
      }),
    );

    render(
      <Wrapper>
        <UncompletedActivityCard
          activity={mockActivity}
          fromDate="2026-01-13"
          instanceId="instance-test-1"
        />
      </Wrapper>,
    );

    await user.click(screen.getByRole("button", { name: "Later" }));
    // Button should be clickable without errors
    expect(screen.getByRole("button", { name: "Later" })).toBeInTheDocument();
  });
});
