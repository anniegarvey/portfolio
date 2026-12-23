import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EnergyPlannerProvider } from "../../../lib/energy-planner/context";
import {
  clearAll,
  storeActivities,
  storeDayPlan,
} from "../../../lib/energy-planner/storage";
import { PointsProvider } from "../../../lib/points/context";
import { WellnessProvider } from "../../../lib/wellness/context";
import { DEFAULT_WELLNESS_METRICS } from "../../../lib/wellness/schema";
import {
  storeWellnessConfig,
  storeWellnessEntries,
} from "../../../lib/wellness/storage";
import { DayPlanner } from ".";

describe("DayPlanner", () => {
  beforeEach(async () => {
    await clearAll();

    // Reset mocks
    vi.clearAllMocks();
  });

  // Mock DndContext to expose handlers
  vi.mock("@dnd-kit/core", async () => {
    const actual = await vi.importActual("@dnd-kit/core");
    return {
      ...actual,
      DndContext: ({
        children,
        onDragEnd,
        onDragStart,
        id,
      }: {
        children: React.ReactNode;
        onDragEnd: (event: {
          active: {
            id: string;
            rect: { current: { translated: unknown } };
            data?: { current?: unknown };
          };
          over: { id: string } | null;
        }) => void;
        onDragStart?: (event: {
          active: { id: string; data?: { current?: unknown } };
        }) => void;
        id?: string;
      }) => (
        <div data-testid={`dnd-context-${id || "default"}`}>
          <button
            data-testid={`trigger-drag-start-${id || "default"}`}
            onClick={(e) => {
              const target = e.currentTarget;
              const activeId = target.getAttribute("data-active") || "a1";
              if (onDragStart) {
                onDragStart({
                  active: { id: activeId },
                });
              }
            }}
            type="button"
          >
            Start Drag
          </button>
          <button
            data-testid={`trigger-drag-${id || "default"}`}
            onClick={(e) => {
              const target = e.currentTarget;
              const activeId = target.getAttribute("data-active") || "a1";
              const overId = target.getAttribute("data-over") || "a2";
              const activeData = target.getAttribute("data-active-data");

              onDragEnd({
                active: {
                  id: activeId,
                  rect: {
                    current: {
                      translated: { left: 0, top: 0, width: 10, height: 10 },
                    },
                  },
                  data: {
                    current: activeData ? JSON.parse(activeData) : undefined,
                  },
                },
                over: overId ? { id: overId } : null,
              });
            }}
            type="button"
          >
            Drag
          </button>
          {children}
        </div>
      ),
      DragOverlay: ({ children }: { children: React.ReactNode }) => (
        <div data-testid="drag-overlay">{children}</div>
      ),
    };
  });

  it("renders the day planner with header", async () => {
    const mockOnEditActivity = vi.fn();
    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Your Day Plan/)).toBeInTheDocument();
    });
  });

  it("displays selected activities count with zero", async () => {
    const mockOnEditActivity = vi.fn();
    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Your Day Plan \(0\)/)).toBeInTheDocument();
    });
  });

  it("displays energy usage summary with zeros", async () => {
    const mockOnEditActivity = vi.fn();
    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Energy Usage vs Capacity")).toBeInTheDocument();
    });
  });

  it("shows empty state message when no activities selected", async () => {
    const mockOnEditActivity = vi.fn();
    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getAllByText("No activities in this zone")).toHaveLength(3); // 3 default zones
    });
  });

  it("shows 'Manage Activities' button", async () => {
    const mockOnEditActivity = vi.fn();
    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Manage Activities")).toBeInTheDocument();
    });
  });

  it("opens modal when 'Manage Activities' button is clicked", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();
    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Manage Activities")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Manage Activities"));

    expect(
      screen.getByRole("heading", { name: "Available Activities" }),
    ).toBeInTheDocument();
  });

  it("verifies header structure is correct", async () => {
    const mockOnEditActivity = vi.fn();
    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Your Day Plan/)).toBeInTheDocument();
    });

    const header = screen.getByText(/Your Day Plan/);
    // Warning should not be present when no activities
    const headerParent = header.parentElement;
    expect(headerParent?.querySelector('[class*="Warning"]')).toBeNull();
  });
});

describe("DayPlanner with populated data", () => {
  beforeEach(async () => {
    await clearAll();
  });

  it("renders selected activities and warning when capacity exceeded", async () => {
    const mockOnEditActivity = vi.fn();
    const today = new Date().toISOString().split("T")[0];

    const activity1 = {
      id: "a1",
      title: "Available Activity",
      energyCost: { physical: 10, social: 10, executive: 10 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
      completed: false,
    };
    const activity2 = {
      id: "a2",
      title: "Selected Activity",
      energyCost: { physical: 10, social: 10, executive: 10 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
      completed: false,
    };

    await storeActivities([activity1, activity2]);
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [
        { id: "inst-a2", sourceActivityId: "a2", completed: true },
      ],
      dailyCapacity: { physical: 5, social: 5, executive: 5 },
    });

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Over today's/)).toBeInTheDocument();
    });

    expect(
      within(screen.getByTestId("selected-activities")).getByText(
        "Selected Activity",
      ),
    ).toBeInTheDocument();
  });

  it("renders multiple selected activities in sortable list", async () => {
    const mockOnEditActivity = vi.fn();
    const today = new Date().toISOString().split("T")[0];

    const activity1 = {
      id: "a1",
      title: "First Activity",
      energyCost: { physical: 10, social: 10, executive: 10 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
      completed: false,
    };
    const activity2 = {
      id: "a2",
      title: "Second Activity",
      energyCost: { physical: 5, social: 5, executive: 5 },
      factors: {
        initiationDifficulty: 3,
        terminationDifficulty: 2,
        isRestorative: false,
      },
      createdAt: new Date(),
      completed: false,
    };

    await storeActivities([activity1, activity2]);
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [
        { id: "inst-a1", sourceActivityId: "a1", completed: false },
        { id: "inst-a2", sourceActivityId: "a2", completed: false },
      ],
      dailyCapacity: { physical: 50, social: 50, executive: 50 },
    });

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("First Activity")).toBeInTheDocument();
    });
    expect(screen.getByText("Second Activity")).toBeInTheDocument();
    expect(screen.getByText(/Your Day Plan \(2\)/)).toBeInTheDocument();
  });

  it("adds activity from modal and closes modal", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();

    const activity1 = {
      id: "a1",
      title: "Available Activity",
      energyCost: { physical: 5, social: 5, executive: 5 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
      completed: false,
    };

    await storeActivities([activity1]);

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Manage Activities")).toBeInTheDocument();
    });

    // Open modal
    await user.click(screen.getByText("Manage Activities"));
    expect(
      screen.getByRole("heading", { name: "Available Activities" }),
    ).toBeInTheDocument();

    // Wait for the activity to appear in the modal (async state update)
    await waitFor(() => {
      expect(
        within(screen.getByRole("dialog")).getByText("Available Activity"),
      ).toBeInTheDocument();
    });

    // Click Add to day button
    await user.click(screen.getByLabelText("Add to day"));

    // Modal should close - Available Activities title should be gone
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("displays uncompleted activities from previous days", async () => {
    const mockOnEditActivity = vi.fn();

    const activity1 = {
      id: "a1",
      title: "Uncompleted From Yesterday",
      energyCost: { physical: 5, social: 5, executive: 5 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
      completed: false,
    };

    await storeActivities([activity1]);

    // Set up yesterday's plan with uncompleted activity
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0];

    await storeDayPlan(yesterdayStr, {
      date: yesterdayStr,
      plannedInstances: [
        { id: "inst-a1", sourceActivityId: "a1", completed: false },
      ],
      dailyCapacity: { physical: 50, social: 50, executive: 50 },
    });

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Still waiting from earlier days/),
      ).toBeInTheDocument();
    });

    expect(screen.getByText("Uncompleted From Yesterday")).toBeInTheDocument();
  });

  it("closes modal when close button is clicked", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Manage Activities")).toBeInTheDocument();
    });

    // Open modal
    await user.click(screen.getByText("Manage Activities"));
    expect(
      screen.getByRole("heading", { name: "Available Activities" }),
    ).toBeInTheDocument();

    // Close via close button
    await user.click(screen.getByLabelText("Close modal"));

    // Modal should be closed
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("reorders available activities via drag and drop", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();

    const activity1 = {
      id: "a1",
      title: "Activity 1",
      energyCost: { physical: 10, social: 10, executive: 10 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
      completed: false,
    };
    const activity2 = {
      id: "a2",
      title: "Activity 2",
      energyCost: { physical: 5, social: 5, executive: 5 },
      factors: {
        initiationDifficulty: 3,
        terminationDifficulty: 2,
        isRestorative: false,
      },
      createdAt: new Date(),
      completed: false,
    };

    await storeActivities([activity1, activity2]);

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    // Open modal to see available activities DndContext
    await waitFor(() => {
      expect(screen.getByText("Manage Activities")).toBeInTheDocument();
    });
    await user.click(screen.getByText("Manage Activities"));

    await waitFor(() => {
      expect(
        within(screen.getByRole("dialog")).getByText("Activity 1"),
      ).toBeInTheDocument();
    });

    const buttons = screen.getAllByText("Drag");
    // There should be 2 buttons now (one for main list, one for modal list)
    expect(buttons).toHaveLength(2);

    // Click the second one (modal)
    await user.click(buttons[1]);
  });

  it("reorders selected activities via drag and drop", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();
    const today = new Date().toISOString().split("T")[0];

    const activity1 = {
      id: "a1",
      title: "Activity 1",
      energyCost: { physical: 10, social: 10, executive: 10 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
    };
    const activity2 = {
      id: "a2",
      title: "Activity 2",
      energyCost: { physical: 5, social: 5, executive: 5 },
      factors: {
        initiationDifficulty: 3,
        terminationDifficulty: 2,
        isRestorative: false,
      },
      createdAt: new Date(),
    };

    await storeActivities([activity1, activity2]);
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [
        { id: "inst-a1", sourceActivityId: "a1", completed: false },
        { id: "inst-a2", sourceActivityId: "a2", completed: false },
      ],
      dailyCapacity: { physical: 100, social: 100, executive: 100 },
    });

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Activity 1")).toBeInTheDocument();
    });

    const buttons = screen.getAllByText("Drag");
    // Should be at least 1 (main list)
    expect(buttons.length).toBeGreaterThan(0);

    // Click first one
    await user.click(buttons[0]);

    // Handler called.
  });

  it("reorders selected activities across zones", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();
    const today = new Date().toISOString().split("T")[0];

    const activity1 = {
      id: "a1",
      title: "Activity 1",
      energyCost: { physical: 10, social: 10, executive: 10 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
      zoneId: "morning",
    };
    const activity2 = {
      id: "a2",
      title: "Activity 2",
      energyCost: { physical: 5, social: 5, executive: 5 },
      factors: {
        initiationDifficulty: 3,
        terminationDifficulty: 2,
        isRestorative: false,
      },
      createdAt: new Date(),
      zoneId: "afternoon",
    };
    await storeActivities([activity1, activity2]);

    await storeDayPlan(today, {
      date: today,
      plannedInstances: [
        {
          id: "inst-a1",
          sourceActivityId: "a1",
          completed: false,
          zoneId: "morning",
        },
        {
          id: "inst-a2",
          sourceActivityId: "a2",
          completed: false,
          zoneId: "afternoon",
        },
      ],
      dailyCapacity: { physical: 100, social: 100, executive: 100 },
    });

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Activity 1")).toBeInTheDocument();
      expect(screen.getByText("Activity 2")).toBeInTheDocument();
    });

    // Simulate dragging inst-a1 (morning) to inst-a2 (afternoon)
    const dragBtn = screen.getByTestId("trigger-drag-default");
    dragBtn.setAttribute("data-active", "inst-a1");
    dragBtn.setAttribute("data-over", "inst-a2");

    await user.click(dragBtn);

    // Verify persistence update
    await waitFor(async () => {
      const { fetchDayPlan } = await import(
        "../../../lib/energy-planner/storage"
      );
      const plan = await fetchDayPlan(today);
      const a1 = plan?.plannedInstances?.find(
        (i) => i.sourceActivityId === "a1",
      );
      expect(a1?.zoneId).toBe("afternoon");
    });
  });

  it("opens the new activity form from a zone when there's nothing to pick", async () => {
    const user = userEvent.setup();
    const mockOnOpenCreateActivity = vi.fn();

    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={vi.fn()}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Manage Activities")).toBeInTheDocument();
    });

    await user.click(screen.getAllByText("Add Activity")[1]);

    expect(mockOnOpenCreateActivity).toHaveBeenCalledWith({
      date: expect.any(String),
      zoneId: "afternoon",
    });
    expect(
      screen.queryByRole("heading", { name: "Available Activities" }),
    ).not.toBeInTheDocument();
  });

  it("handles adding activity to specific zone", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();
    const mockOnOpenCreateActivity = vi.fn();

    // Setup available activity
    const activity1 = {
      id: "a1",
      title: "Available Activity",
      energyCost: { physical: 5, social: 5, executive: 5 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
      completed: false,
    };
    await storeActivities([activity1]);

    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Manage Activities")).toBeInTheDocument();
    });

    // Find "Add Activity" button for a specific zone (Afternoon is index 1)
    const addButtons = screen.getAllByText("Add Activity");
    expect(addButtons).toHaveLength(3);

    await user.click(addButtons[1]);

    // Modal opens
    expect(
      screen.getByRole("heading", { name: "Available Activities" }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        within(screen.getByRole("dialog")).getByText("Available Activity"),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByLabelText("Add to day"));

    // Verify activity added to Afternoon zone
    const today = new Date().toISOString().split("T")[0];
    await waitFor(async () => {
      const { fetchDayPlan } = await import(
        "../../../lib/energy-planner/storage"
      );
      const plan = await fetchDayPlan(today);
      const a1 = plan?.plannedInstances?.find(
        (i) => i.sourceActivityId === "a1",
      );
      expect(a1?.zoneId).toBe("afternoon");
    });
  });

  it("moves activity to a zone container", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();
    const today = new Date().toISOString().split("T")[0];

    const activity1 = {
      id: "a1",
      title: "Activity 1",
      energyCost: { physical: 10, social: 10, executive: 10 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
    };

    await storeActivities([activity1]);
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [
        {
          id: "inst-a1",
          sourceActivityId: "a1",
          completed: false,
          zoneId: "morning",
        },
      ],
      dailyCapacity: { physical: 100, social: 100, executive: 100 },
    });

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Activity 1")).toBeInTheDocument();
    });

    // Simulate dragging inst-a1 (morning) to Afternoon Zone container
    const dragBtn = screen.getByTestId("trigger-drag-default");
    dragBtn.setAttribute("data-active", "inst-a1");
    // Assuming afternoon zone id is "afternoon"
    dragBtn.setAttribute("data-over", "afternoon");

    await user.click(dragBtn);

    await waitFor(async () => {
      const { fetchDayPlan } = await import(
        "../../../lib/energy-planner/storage"
      );
      const plan = await fetchDayPlan(today);
      const a1 = plan?.plannedInstances?.find(
        (i) => i.sourceActivityId === "a1",
      );
      expect(a1?.zoneId).toBe("afternoon");
    });
  });

  it("handles fallback to first zone when zoneId is invalid", async () => {
    const mockOnEditActivity = vi.fn();
    const today = new Date().toISOString().split("T")[0];

    const activity1 = {
      id: "a1",
      title: "Activity with Invalid Zone",
      energyCost: { physical: 10, social: 10, executive: 10 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
    };

    await storeActivities([activity1]);
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [
        {
          id: "inst-a1",
          sourceActivityId: "a1",
          completed: false,
          zoneId: "invalid-zone-id",
        },
      ],
      dailyCapacity: { physical: 100, social: 100, executive: 100 },
    });

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText("Activity with Invalid Zone"),
      ).toBeInTheDocument();
    });

    // Should default to first zone (Morning)
    const morningZone = screen.getByTestId("zone-morning");
    expect(morningZone).toHaveTextContent("Activity with Invalid Zone");
  });

  it("opens zone manager when manager button is clicked", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();
    const mockOnOpenCreateActivity = vi.fn();

    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getAllByTitle("Manage Zones")).toHaveLength(3);
    });

    const manageButtons = screen.getAllByTitle("Manage Zones");
    await user.click(manageButtons[0]);

    expect(
      screen.getByRole("heading", { name: "Manage Zones" }),
    ).toBeInTheDocument();
  });

  it("activates activity active state on drag start", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();
    const today = new Date().toISOString().split("T")[0];

    const activity1 = {
      id: "a1",
      title: "Activity 1",
      energyCost: { physical: 10, social: 10, executive: 10 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
    };

    await storeActivities([activity1]);
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [
        {
          id: "inst-a1",
          sourceActivityId: "a1",
          completed: false,
          zoneId: "morning",
        },
      ],
      dailyCapacity: { physical: 100, social: 100, executive: 100 },
    });

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Activity 1")).toBeInTheDocument();
    });

    // Start drag
    const startDragBtn = screen.getByTestId("trigger-drag-start-default");
    startDragBtn.setAttribute("data-active", "inst-a1");
    await user.click(startDragBtn);

    // activeActivity should be set, and DragOverlay should render it
    await waitFor(() => {
      const overlay = screen.getByTestId("drag-overlay");
      expect(overlay).toHaveTextContent("Activity 1");
    });
  });

  it("handles drag start with unknown instance ID (no-op)", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();
    const today = new Date().toISOString().split("T")[0];

    const activity1 = {
      id: "a1",
      title: "Activity 1",
      energyCost: { physical: 10, social: 10, executive: 10 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
    };

    await storeActivities([activity1]);
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [
        {
          id: "inst-a1",
          sourceActivityId: "a1",
          completed: false,
          zoneId: "morning",
        },
      ],
      dailyCapacity: { physical: 100, social: 100, executive: 100 },
    });

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Activity 1")).toBeInTheDocument();
    });

    // Drag start with an ID that doesn't exist in resolvedActivities — hits the false branch
    const startDragBtn = screen.getByTestId("trigger-drag-start-default");
    startDragBtn.setAttribute("data-active", "nonexistent-id");
    await user.click(startDragBtn);

    // Overlay should be empty since no activity matched
    const overlay = screen.getByTestId("drag-overlay");
    expect(overlay).toBeEmptyDOMElement();
  });

  it("handles drag end with no drop target (null over)", async () => {
    const user = userEvent.setup();
    const mockOnEditActivity = vi.fn();
    const today = new Date().toISOString().split("T")[0];

    const activity1 = {
      id: "a1",
      title: "Activity 1",
      energyCost: { physical: 10, social: 10, executive: 10 },
      factors: {
        initiationDifficulty: 5,
        terminationDifficulty: 3,
        isRestorative: false,
      },
      createdAt: new Date(),
    };

    await storeActivities([activity1]);
    await storeDayPlan(today, {
      date: today,
      plannedInstances: [
        {
          id: "inst-a1",
          sourceActivityId: "a1",
          completed: false,
          zoneId: "morning",
        },
      ],
      dailyCapacity: { physical: 100, social: 100, executive: 100 },
    });

    const mockOnOpenCreateActivity = vi.fn();
    render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <DayPlanner
            onEditActivity={mockOnEditActivity}
            onOpenCreateActivity={mockOnOpenCreateActivity}
          />
        </EnergyPlannerProvider>
      </PointsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Activity 1")).toBeInTheDocument();
    });

    // Empty data-over → mock passes null as `over`, hitting the early return
    const dragBtn = screen.getByTestId("trigger-drag-default");
    dragBtn.setAttribute("data-active", "inst-a1");
    dragBtn.setAttribute("data-over", "");
    await user.click(dragBtn);

    // Activity should still be in morning zone (no zone change)
    await waitFor(async () => {
      const { fetchDayPlan } = await import(
        "../../../lib/energy-planner/storage"
      );
      const plan = await fetchDayPlan(today);
      const a1 = plan?.plannedInstances?.find(
        (i) => i.sourceActivityId === "a1",
      );
      expect(a1?.zoneId).toBe("morning");
    });
  });
});

describe("DayPlanner – wellness integration", () => {
  beforeEach(async () => {
    await clearAll();
    await storeWellnessConfig({
      enabled: true,
      anchorDate: "2024-01-01",
      frequency: 1,
      unit: "weeks",
      metrics: DEFAULT_WELLNESS_METRICS,
    });
    vi.clearAllMocks();
    // A returning visitor: the first day shows a note instead of the check
    localStorage.setItem("energy-planner-visit-count", "1");
    localStorage.setItem("energy-planner-last-visit", "2000-01-01");
  });

  function renderWithWellness() {
    return render(
      <PointsProvider>
        <EnergyPlannerProvider>
          <WellnessProvider>
            <DayPlanner
              onEditActivity={vi.fn()}
              onOpenCreateActivity={vi.fn()}
            />
          </WellnessProvider>
        </EnergyPlannerProvider>
      </PointsProvider>,
    );
  }

  it("shows the pending wellness check folded to one line until opened", async () => {
    const user = userEvent.setup();
    renderWithWellness();

    await user.click(await screen.findByRole("button", { name: "Open" }));
    expect(
      screen.getByText(/A quick check of how you've been/),
    ).toBeInTheDocument();
  });

  it("on the first day, says the check starts tomorrow and links to its setup", async () => {
    localStorage.clear();
    const user = userEvent.setup();
    renderWithWellness();

    const setup = await screen.findByRole("button", {
      name: "Set up check-ins",
    });
    expect(screen.queryByLabelText("Wellness check")).not.toBeInTheDocument();

    await user.click(setup);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("gear button on wellness card opens the config modal", async () => {
    const user = userEvent.setup();
    renderWithWellness();
    await user.click(await screen.findByRole("button", { name: "Open" }));

    await user.click(
      screen.getByRole("button", { name: "Configure wellness check" }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("dialog", { name: "Wellness Check Settings" }),
      ).toBeInTheDocument();
    });
  });

  it("shows undo toast after clicking opt-out on the wellness card", async () => {
    const user = userEvent.setup();
    renderWithWellness();
    await user.click(await screen.findByRole("button", { name: "Open" }));

    await user.click(
      screen.getByRole("button", { name: "Turn off wellness checks" }),
    );

    await waitFor(() => {
      expect(screen.queryByLabelText("Wellness check")).not.toBeInTheDocument();
      expect(
        screen.getByText(/wellness checks turned off/i),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();
    });
  });

  it("clicking Undo re-enables the wellness card", async () => {
    const user = userEvent.setup();
    renderWithWellness();
    await user.click(await screen.findByRole("button", { name: "Open" }));

    await user.click(
      screen.getByRole("button", { name: "Turn off wellness checks" }),
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Undo" }));

    await waitFor(() => {
      expect(screen.getByLabelText("Wellness check")).toBeInTheDocument();
    });
  });

  it("dismiss button on the undo banner hides the banner", async () => {
    const user = userEvent.setup();
    renderWithWellness();
    await user.click(await screen.findByRole("button", { name: "Open" }));

    await user.click(
      screen.getByRole("button", { name: "Turn off wellness checks" }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Dismiss" }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Dismiss" }));

    await waitFor(() => {
      expect(
        screen.queryByText(/wellness checks turned off/i),
      ).not.toBeInTheDocument();
    });
  });

  it("shows 'Edit today's check' when current period has a saved entry", async () => {
    const today = new Date().toISOString().split("T")[0];
    await storeWellnessEntries([
      {
        id: "test-entry-amend",
        date: today,
        metrics: [
          {
            metricId: DEFAULT_WELLNESS_METRICS[0].id,
            label: "Overall mood",
            value: 3,
          },
        ],
      },
    ]);

    renderWithWellness();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Edit today's check" }),
      ).toBeInTheDocument();
    });
  });

  it("clicking 'Edit today's check' opens the amend card pre-filled", async () => {
    const user = userEvent.setup();
    const today = new Date().toISOString().split("T")[0];
    await storeWellnessEntries([
      {
        id: "test-entry-amend-2",
        date: today,
        metrics: [
          {
            metricId: DEFAULT_WELLNESS_METRICS[0].id,
            label: "Overall mood",
            value: 4,
          },
        ],
      },
    ]);

    renderWithWellness();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Edit today's check" }),
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "Edit today's check" }),
    );

    await waitFor(() => {
      expect(screen.getByLabelText("Wellness check")).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "4" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("saving the amend card closes it and shows 'Edit today's check' again", async () => {
    const user = userEvent.setup();
    const today = new Date().toISOString().split("T")[0];
    await storeWellnessEntries([
      {
        id: "test-entry-amend-3",
        date: today,
        metrics: [
          {
            metricId: DEFAULT_WELLNESS_METRICS[0].id,
            label: "Overall mood",
            value: 4,
          },
        ],
      },
    ]);

    renderWithWellness();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Edit today's check" }),
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "Edit today's check" }),
    );

    await waitFor(() => {
      expect(screen.getByLabelText("Wellness check")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.queryByLabelText("Wellness check")).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Edit today's check" }),
      ).toBeInTheDocument();
    });
  });

  describe("moving a hard-to-start activity", () => {
    async function renderWithActivity(initiationDifficulty: number) {
      const today = new Date().toISOString().split("T")[0];
      await storeActivities([
        {
          id: "hard-1",
          title: "Tax return",
          energyCost: { physical: 0, social: 0, executive: 5 },
          factors: {
            initiationDifficulty,
            terminationDifficulty: 0,
            isRestorative: false,
          },
          createdAt: new Date(),
        },
      ]);
      await storeDayPlan(today, {
        date: today,
        plannedInstances: [
          { id: "inst-hard-1", sourceActivityId: "hard-1", completed: false },
        ],
        dailyCapacity: { physical: 50, social: 50, executive: 50 },
      });

      const onEditActivity = vi.fn();
      render(
        <PointsProvider>
          <EnergyPlannerProvider>
            <DayPlanner
              onEditActivity={onEditActivity}
              onOpenCreateActivity={vi.fn()}
            />
          </EnergyPlannerProvider>
        </PointsProvider>,
      );
      await screen.findByText("Tax return");

      const user = userEvent.setup();
      await user.click(screen.getByLabelText("Move activity"));
      await user.click(screen.getByText("Tomorrow"));
      return { user, onEditActivity };
    }

    it("shows a kind note offering to shrink the first step", async () => {
      const { user, onEditActivity } = await renderWithActivity(8);

      expect(
        await screen.findByText(/Moved \u201cTax return\u201d/),
      ).toBeInTheDocument();
      await user.click(
        screen.getByRole("button", { name: "Shrink first step" }),
      );

      expect(onEditActivity).toHaveBeenCalledWith(
        expect.objectContaining({ id: "hard-1" }),
      );
      expect(screen.queryByText(/Moved/)).not.toBeInTheDocument();
    });

    it("can be dismissed", async () => {
      const { user } = await renderWithActivity(8);
      await screen.findByText(/Moved/);
      await user.click(screen.getByRole("button", { name: "Dismiss" }));
      expect(screen.queryByText(/Moved/)).not.toBeInTheDocument();
    });

    it("stays quiet for an easy activity", async () => {
      await renderWithActivity(2);
      await waitFor(() => {
        expect(screen.queryByText("Tax return")).not.toBeInTheDocument();
      });
      expect(screen.queryByText(/Moved/)).not.toBeInTheDocument();
    });
  });

  describe("ideas shelf", () => {
    const idea = {
      id: "idea-1",
      title: "Repot the monstera",
      energyCost: {},
      factors: {
        initiationDifficulty: 0,
        terminationDifficulty: 0,
        isRestorative: false,
      },
      createdAt: new Date(),
    };

    async function renderWithIdea() {
      await storeActivities([idea]);
      render(
        <PointsProvider>
          <EnergyPlannerProvider>
            <DayPlanner
              onEditActivity={vi.fn()}
              onOpenCreateActivity={vi.fn()}
            />
          </EnergyPlannerProvider>
        </PointsProvider>,
      );
      await waitFor(() => {
        expect(
          within(screen.getByTestId("ideas-shelf")).getByText(
            "Repot the monstera",
          ),
        ).toBeInTheDocument();
      });
    }

    it("shows unplanned one-offs under the zones", async () => {
      await renderWithIdea();
      expect(
        screen.getByRole("heading", { name: "Waiting to be planned (1)" }),
      ).toBeInTheDocument();
    });

    it("draws the idea under the pointer while dragging", async () => {
      const user = userEvent.setup();
      await renderWithIdea();

      const startBtn = screen.getByTestId("trigger-drag-start-default");
      startBtn.setAttribute("data-active", "idea:idea-1");
      await user.click(startBtn);

      expect(screen.getByTestId("drag-overlay")).toHaveTextContent(
        "Repot the monstera",
      );
    });

    it("plans an idea dropped on a zone, in that zone", async () => {
      const user = userEvent.setup();
      await renderWithIdea();

      const dragBtn = screen.getByTestId("trigger-drag-default");
      dragBtn.setAttribute("data-active", "idea:idea-1");
      dragBtn.setAttribute("data-over", "evening");
      await user.click(dragBtn);

      await waitFor(() => {
        expect(
          within(screen.getByTestId("zone-evening")).getByText(
            "Repot the monstera",
          ),
        ).toBeInTheDocument();
      });
      expect(
        screen.getByRole("heading", { name: "Waiting to be planned (0)" }),
      ).toBeInTheDocument();
    });

    it("leaves an idea on the shelf when dropped outside the zones", async () => {
      const user = userEvent.setup();
      await renderWithIdea();

      const dragBtn = screen.getByTestId("trigger-drag-default");
      dragBtn.setAttribute("data-active", "idea:idea-1");
      dragBtn.setAttribute("data-over", "");
      await user.click(dragBtn);

      expect(
        screen.getByRole("heading", { name: "Waiting to be planned (1)" }),
      ).toBeInTheDocument();
    });

    it("isn't shown on past days", async () => {
      const user = userEvent.setup();
      await renderWithIdea();

      await user.click(screen.getByRole("button", { name: /previous day/i }));

      await waitFor(() => {
        expect(screen.queryByTestId("ideas-shelf")).not.toBeInTheDocument();
      });
    });
  });
});
