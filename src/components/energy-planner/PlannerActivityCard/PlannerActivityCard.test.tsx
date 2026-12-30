import type {
  DraggableAttributes,
  DraggableSyntheticListeners,
} from "@dnd-kit/core";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EnergyPlannerProvider } from "../../../lib/energy-planner/context";
import type {
  Activity,
  PlannedInstance,
} from "../../../lib/energy-planner/schema";
import { PointsProvider } from "../../../lib/points/context";
import { AvailableActivityCard, PlannedActivityCard } from ".";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <PointsProvider>
    <EnergyPlannerProvider>{children}</EnergyPlannerProvider>
  </PointsProvider>
);

const mockActivity: Activity = {
  id: "activity-1",
  title: "Test Activity",
  createdAt: new Date(),
  energyCost: { physical: 10, social: 20, executive: 5 },
};

const mockInstance: PlannedInstance = {
  id: "instance-1",
  sourceActivityId: "activity-1",
  completed: false,
};

// ─── PlannedActivityCard ──────────────────────────────────────────────────────

describe("PlannedActivityCard", () => {
  it("renders activity title and energy costs", () => {
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.getByText("Test Activity")).toBeInTheDocument();
    expect(screen.getByTitle("10 Physical")).toBeInTheDocument();
    expect(screen.getByTitle("20 Social")).toBeInTheDocument();
    expect(screen.getByTitle("5 Executive")).toBeInTheDocument();
    expect(screen.queryByText("No cost yet")).not.toBeInTheDocument();
  });

  it("asks for an energy cost when the activity has none", () => {
    render(
      <PlannedActivityCard
        activity={{ ...mockActivity, energyCost: { physical: 0 } }}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.getByText("No cost yet")).toBeInTheDocument();
  });

  it("calls onEdit when title is clicked", async () => {
    const user = userEvent.setup();
    const mockOnEdit = vi.fn();
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="today"
        instance={mockInstance}
        onEdit={mockOnEdit}
      />,
      { wrapper },
    );

    await user.click(screen.getByText("Test Activity"));
    expect(mockOnEdit).toHaveBeenCalledWith(mockActivity);
  });

  describe("finished look", () => {
    afterEach(() => localStorage.clear());

    const look = () =>
      document
        .querySelector("[data-finished-look]")
        ?.getAttribute("data-finished-look");

    function FinishableCard() {
      const [completed, setCompleted] = useState(false);
      return (
        <PlannedActivityCard
          activity={mockActivity}
          completed={completed}
          dayContext="today"
          instance={{ ...mockInstance, completed }}
          onEdit={vi.fn()}
          onToggleCompletion={() => setCompleted((c) => !c)}
        />
      );
    }

    it("grows a flower, and takes it back when undone", async () => {
      const user = userEvent.setup();
      render(<FinishableCard />, { wrapper });
      expect(look()).toBeUndefined();

      await user.click(screen.getByRole("button", { name: "Mark as done" }));
      expect(look()).toBe("flower");

      await user.click(
        screen.getByRole("button", { name: "Mark as not done" }),
      );
      expect(look()).toBeUndefined();
    });

    it.each([
      ["paint", "paint"],
      ["plain", undefined],
    ])("follows the setting: %s", async (setting, expected) => {
      localStorage.setItem("energy-planner-finished-look", setting);
      const user = userEvent.setup();
      render(<FinishableCard />, { wrapper });
      await user.click(screen.getByRole("button", { name: "Mark as done" }));
      expect(look()).toBe(expected);
    });
  });

  describe("getting-started help", () => {
    // Put off on 7 recent days, which makes it hard to start
    const putOff = (days: number) =>
      Array.from(
        { length: days },
        (_, i) =>
          new Date(Date.now() - (i + 1) * 86_400_000)
            .toISOString()
            .split("T")[0],
      );
    const hardActivity: Activity = { ...mockActivity, putOffDates: putOff(7) };

    function renderCard(
      activity: Activity,
      props: Partial<React.ComponentProps<typeof PlannedActivityCard>> = {},
    ) {
      const onEdit = vi.fn();
      render(
        <PlannedActivityCard
          activity={activity}
          dayContext="today"
          instance={mockInstance}
          onEdit={onEdit}
          {...props}
        />,
        { wrapper },
      );
      return onEdit;
    }

    it("shows the chosen helpers so activities can be chained", () => {
      renderCard({ ...mockActivity, helpers: ["Audiobook", "Coffee"] });
      const helpers = screen.getByText("Helpers:").parentElement;
      expect(helpers).toHaveTextContent("Helpers:AudiobookCoffee");
    });

    it("shows no helpers when none are chosen", () => {
      renderCard({ ...mockActivity, helpers: [] });
      expect(screen.queryByText("Helpers:")).not.toBeInTheDocument();
    });

    it("shows the first tiny step", () => {
      renderCard({ ...mockActivity, firstStep: "Open the folder" });
      expect(
        screen.getByText("First step: Open the folder"),
      ).toBeInTheDocument();
    });

    it("hides the first step once completed", () => {
      renderCard(
        { ...mockActivity, firstStep: "Open the folder" },
        { completed: true },
      );
      expect(screen.queryByText(/First step:/)).not.toBeInTheDocument();
    });

    it("offers no hint for an activity that is easy to start", () => {
      renderCard({ ...mockActivity, putOffDates: putOff(6) });
      expect(screen.queryByText(/Hard to start\?/)).not.toBeInTheDocument();
    });

    it.each([
      [{}, "Hard to start? Add a step or helper"],
      [{ helpers: ["Coffee"] }, "Hard to start? Add a tiny first step"],
      [{ firstStep: "Sit down" }, "Hard to start? Add a helper or time"],
      [
        { firstStep: "Sit down", helpers: ["Coffee"] },
        "Hard to start? Pick a time to begin",
      ],
    ])("hints only at what is missing, given %o", (extra, hint) => {
      renderCard({ ...hardActivity, ...extra });
      expect(screen.getByRole("button", { name: hint })).toBeVisible();
    });

    it("opens the editor from the hint on a hard-to-start activity", async () => {
      const user = userEvent.setup();
      const onEdit = renderCard(hardActivity);
      await user.click(
        screen.getByRole("button", {
          name: "Hard to start? Add a step or helper",
        }),
      );
      expect(onEdit).toHaveBeenCalledWith(hardActivity);
    });

    it("stops hinting once it has a first step and a time", () => {
      renderCard({
        ...hardActivity,
        firstStep: "Open the folder",
        reminderTime: "10:00",
      });
      expect(screen.queryByText(/Hard to start\?/)).not.toBeInTheDocument();
    });

    it("doesn't hint on past days or once done", () => {
      renderCard(hardActivity, { dayContext: "past" });
      renderCard(hardActivity, { completed: true });
      expect(screen.queryByText(/Hard to start\?/)).not.toBeInTheDocument();
    });
  });

  it("shows move button on today, allowing return to unplanned", async () => {
    const user = userEvent.setup();
    const mockOnRemove = vi.fn();
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
        onRemove={mockOnRemove}
      />,
      { wrapper },
    );

    const moveButton = screen.getByLabelText("Move activity");
    expect(moveButton).toBeInTheDocument();

    await user.click(moveButton);

    expect(screen.getByText("Tomorrow")).toBeInTheDocument();
    expect(screen.getByText("Return to unplanned")).toBeInTheDocument();

    await user.click(screen.getByText("Return to unplanned"));
    expect(mockOnRemove).toHaveBeenCalledWith("instance-1");
  });

  it("shows completion toggle on today", async () => {
    const user = userEvent.setup();
    const mockOnToggleCompletion = vi.fn();
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
        onToggleCompletion={mockOnToggleCompletion}
      />,
      { wrapper },
    );

    const toggleButton = screen.getByLabelText("Mark as done");
    expect(toggleButton).toBeInTheDocument();

    await user.click(toggleButton);
    expect(mockOnToggleCompletion).toHaveBeenCalledWith("instance-1");
  });

  it("shows 'Mark as not done' when activity is completed", () => {
    render(
      <PlannedActivityCard
        activity={mockActivity}
        completed
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
        onToggleCompletion={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.getByLabelText("Mark as not done")).toBeInTheDocument();
  });

  it("keeps the undo button neutral rather than danger red", () => {
    render(
      <PlannedActivityCard
        activity={mockActivity}
        completed
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
        onToggleCompletion={vi.fn()}
      />,
      { wrapper },
    );

    const undo = screen.getByLabelText("Mark as not done");
    expect(undo.getAttribute("style") ?? "").not.toContain("rose");
  });

  it("toggles completion when clicked on a completed activity", async () => {
    const user = userEvent.setup();
    const mockOnToggleCompletion = vi.fn();
    render(
      <PlannedActivityCard
        activity={mockActivity}
        completed
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
        onToggleCompletion={mockOnToggleCompletion}
      />,
      { wrapper },
    );

    await user.click(screen.getByLabelText("Mark as not done"));
    expect(mockOnToggleCompletion).toHaveBeenCalledWith("instance-1");
  });

  it("does not show completion toggle when dayContext is future", () => {
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="future"
        instance={mockInstance}
        onEdit={vi.fn()}
        onToggleCompletion={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.queryByLabelText("Mark as done")).not.toBeInTheDocument();
  });

  it("does not show completion toggle when dayContext is past", () => {
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="past"
        instance={mockInstance}
        onEdit={vi.fn()}
        onToggleCompletion={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.queryByLabelText("Mark as done")).not.toBeInTheDocument();
  });

  it("does not show move button when dayContext is past", () => {
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="past"
        instance={mockInstance}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.queryByLabelText("Move activity")).not.toBeInTheDocument();
  });

  it("shows move button on future day", () => {
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="future"
        instance={mockInstance}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.getByLabelText("Move activity")).toBeInTheDocument();
  });

  it("does not show completion toggle when onToggleCompletion is not provided", () => {
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.queryByLabelText("Mark as done")).not.toBeInTheDocument();
  });

  it("shows move button for repeating activities, without return to unplanned option", async () => {
    const user = userEvent.setup();
    const repeatingActivity: Activity = {
      ...mockActivity,
      repeatConfig: { frequency: 1, unit: "days" },
    };

    render(
      <PlannedActivityCard
        activity={repeatingActivity}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
        onMove={vi.fn()}
        onRemove={vi.fn()}
      />,
      { wrapper },
    );

    await user.click(screen.getByLabelText("Move activity"));

    expect(screen.getByText("Tomorrow")).toBeInTheDocument();
    expect(screen.queryByText("Return to unplanned")).not.toBeInTheDocument();
  });

  it("calls onMove when Tomorrow is clicked", async () => {
    const user = userEvent.setup();
    const mockOnMove = vi.fn();
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
        onMove={mockOnMove}
      />,
      { wrapper },
    );

    await user.click(screen.getByLabelText("Move activity"));
    await user.click(screen.getByText("Tomorrow"));

    expect(mockOnMove).toHaveBeenCalledWith("instance-1", expect.any(String));
  });

  describe("shifting later repeats", () => {
    const weekly: Activity = {
      ...mockActivity,
      repeatConfig: { frequency: 1, unit: "weeks" },
    };
    const renderWith = (activity: Activity, onMove = vi.fn()) =>
      render(
        <PlannedActivityCard
          activity={activity}
          dayContext="today"
          instance={mockInstance}
          onEdit={vi.fn()}
          onMove={onMove}
        />,
        { wrapper },
      );

    it.each([
      "Tomorrow onwards",
      "Day after tomorrow onwards",
    ])("moves and shifts the schedule with %s", async (option) => {
      const user = userEvent.setup();
      const onMove = vi.fn();
      renderWith(weekly, onMove);

      await user.click(screen.getByLabelText("Move activity"));
      await user.click(screen.getByText(option));

      expect(onMove).toHaveBeenCalledWith("instance-1", expect.any(String), {
        shiftLaterRepeats: true,
      });
    });

    it("moves to the same day as the plain option", async () => {
      const user = userEvent.setup();
      const onMove = vi.fn();
      renderWith(weekly, onMove);

      await user.click(screen.getByLabelText("Move activity"));
      await user.click(screen.getByText("Tomorrow"));
      await user.click(screen.getByLabelText("Move activity"));
      await user.click(screen.getByText("Tomorrow onwards"));

      expect(onMove.mock.calls[0][1]).toBe(onMove.mock.calls[1][1]);
      expect(onMove.mock.calls[0]).toHaveLength(2);
    });

    it("labels each group of choices for a repeating activity", async () => {
      const user = userEvent.setup();
      renderWith(weekly);

      await user.click(screen.getByLabelText("Move activity"));

      expect(screen.getByText("Move just this one")).toBeVisible();
      expect(screen.getByText("Move and shift later repeats")).toBeVisible();
      expect(screen.getByText("Wait for the next repeat")).toBeVisible();
    });

    it("isn't offered for an activity that repeats every day", async () => {
      const user = userEvent.setup();
      renderWith({
        ...mockActivity,
        repeatConfig: { frequency: 1, unit: "days" },
      });

      await user.click(screen.getByLabelText("Move activity"));

      expect(screen.queryByText("Tomorrow onwards")).not.toBeInTheDocument();
    });

    it("isn't offered for a one-off activity", async () => {
      const user = userEvent.setup();
      renderWith(mockActivity);

      await user.click(screen.getByLabelText("Move activity"));

      expect(screen.queryByText("Tomorrow onwards")).not.toBeInTheDocument();
    });
  });

  describe("easing off rewards", () => {
    // Reduced motion adds points straight away, so the total can be read back
    const renderMovable = (
      dayContext: "today" | "future",
      activity: Activity = mockActivity,
    ) => {
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
      localStorage.clear();
      render(
        <PlannedActivityCard
          activity={activity}
          dayContext={dayContext}
          instance={mockInstance}
          onEdit={vi.fn()}
          onMove={vi.fn()}
        />,
        { wrapper },
      );
    };
    const points = () => localStorage.getItem("energy-planner-points");

    afterEach(() => vi.unstubAllGlobals());

    it.each([
      "Tomorrow",
      "Day after tomorrow",
    ])("awards 1 point for moving today's activity to %s", async (option) => {
      const user = userEvent.setup();
      renderMovable("today");

      await user.click(screen.getByLabelText("Move activity"));
      await user.click(screen.getByText(option));

      expect(points()).toBe("1");
    });

    it("awards 1 point for skipping a repeating activity today", async () => {
      const user = userEvent.setup();
      renderMovable("today", {
        ...mockActivity,
        repeatConfig: { frequency: 1, unit: "days" },
      });

      await user.click(screen.getByLabelText("Move activity"));
      await user.click(screen.getByText("Skip this time"));

      expect(points()).toBe("1");
    });

    it("awards nothing for moving an activity on a future day", async () => {
      const user = userEvent.setup();
      renderMovable("future");

      await user.click(screen.getByLabelText("Move activity"));
      await user.click(screen.getByText("Tomorrow"));

      expect(points()).toBeNull();
    });
  });

  it("renders drag handle when dragHandleProps are provided", () => {
    const dragHandleProps = {
      listeners: {
        onPointerDown: vi.fn(),
      } as unknown as DraggableSyntheticListeners,
      attributes: {
        "data-testid": "drag-handle",
        "aria-pressed": false,
        role: "button",
        tabIndex: 0,
      } as unknown as DraggableAttributes,
      ref: vi.fn(),
    };

    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="today"
        dragHandleProps={dragHandleProps}
        instance={mockInstance}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(
      screen.getByLabelText("Reorder activity: Test Activity"),
    ).toBeInTheDocument();
  });

  it("renders all three energy types with correct values", () => {
    const activityWithDifferentEnergy: Activity = {
      ...mockActivity,
      energyCost: { physical: 25, social: 50, executive: 75 },
    };
    render(
      <PlannedActivityCard
        activity={activityWithDifferentEnergy}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.getByTitle("25 Physical")).toBeInTheDocument();
    expect(screen.getByTitle("50 Social")).toBeInTheDocument();
    expect(screen.getByTitle("75 Executive")).toBeInTheDocument();
  });

  it("names each energy type in full for screen readers", () => {
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.getByTitle("10 Physical")).toHaveTextContent("10 Physical");
  });

  it("shows the repeat icon beside the title", () => {
    render(
      <PlannedActivityCard
        activity={{
          ...mockActivity,
          repeatConfig: { frequency: 1, unit: "days" },
        }}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    const title = screen.getByRole("button", { name: "Test Activity" });
    expect(title.parentElement).toHaveTextContent("Repeats");
  });

  it("gives the done button the primary colour and keeps move neutral", () => {
    render(
      <PlannedActivityCard
        activity={mockActivity}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
        onToggleCompletion={vi.fn()}
      />,
      { wrapper },
    );

    expect(
      screen.getByLabelText("Mark as done").style.getPropertyValue("--btn-bg"),
    ).toBe("var(--color-primary-700)");
    expect(
      screen.getByLabelText("Move activity").style.getPropertyValue("--btn-bg"),
    ).toContain("grey");
  });

  // Undoing a completion isn't destructive, so it shouldn't look like one
  it("keeps the undo button neutral rather than danger red", () => {
    render(
      <PlannedActivityCard
        activity={mockActivity}
        completed
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
        onToggleCompletion={vi.fn()}
      />,
      { wrapper },
    );

    expect(
      screen
        .getByLabelText("Mark as not done")
        .style.getPropertyValue("--btn-bg"),
    ).toContain("grey");
  });

  it("does not render energy badge if cost is 0", () => {
    const activityWithZeroCost: Activity = {
      ...mockActivity,
      energyCost: { physical: 0, social: 10, executive: 0 },
    };
    render(
      <PlannedActivityCard
        activity={activityWithZeroCost}
        dayContext="today"
        instance={mockInstance}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.queryByTitle(/Physical/)).not.toBeInTheDocument();
    expect(screen.getByTitle("10 Social")).toBeInTheDocument();
    expect(screen.queryByTitle(/Executive/)).not.toBeInTheDocument();
  });
});

// ─── AvailableActivityCard ────────────────────────────────────────────────────

describe("AvailableActivityCard", () => {
  it("renders activity title and energy costs", () => {
    render(<AvailableActivityCard activity={mockActivity} onEdit={vi.fn()} />, {
      wrapper,
    });

    expect(screen.getByText("Test Activity")).toBeInTheDocument();
    expect(screen.getByTitle("10 Physical")).toBeInTheDocument();
    expect(screen.getByTitle("20 Social")).toBeInTheDocument();
    expect(screen.getByTitle("5 Executive")).toBeInTheDocument();
  });

  it("calls onEdit when title is clicked", async () => {
    const user = userEvent.setup();
    const mockOnEdit = vi.fn();
    render(
      <AvailableActivityCard activity={mockActivity} onEdit={mockOnEdit} />,
      {
        wrapper,
      },
    );

    await user.click(screen.getByText("Test Activity"));
    expect(mockOnEdit).toHaveBeenCalledWith(mockActivity);
  });

  it("shows add button for one-off activity", async () => {
    const user = userEvent.setup();
    const mockOnAdd = vi.fn();
    render(
      <AvailableActivityCard
        activity={mockActivity}
        onAdd={mockOnAdd}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    const addButton = screen.getByLabelText("Add to day");
    expect(addButton).toBeInTheDocument();

    await user.click(addButton);
    expect(mockOnAdd).toHaveBeenCalledWith("activity-1");
  });

  it("does not show add button when onAdd is not provided", () => {
    render(<AvailableActivityCard activity={mockActivity} onEdit={vi.fn()} />, {
      wrapper,
    });

    expect(screen.queryByLabelText("Add to day")).not.toBeInTheDocument();
  });

  it("does not show add button for repeating activities", () => {
    const repeatingActivity: Activity = {
      ...mockActivity,
      repeatConfig: { frequency: 1, unit: "days" },
    };
    render(
      <AvailableActivityCard
        activity={repeatingActivity}
        onAdd={vi.fn()}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.queryByLabelText("Add to day")).not.toBeInTheDocument();
  });

  it("shows delete button and calls onDelete when clicked", async () => {
    const user = userEvent.setup();
    const mockOnDelete = vi.fn();
    render(
      <AvailableActivityCard
        activity={mockActivity}
        onDelete={mockOnDelete}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    const deleteButton = screen.getByLabelText("Delete activity");
    expect(deleteButton).toBeInTheDocument();

    await user.click(deleteButton);
    expect(mockOnDelete).toHaveBeenCalledWith(mockActivity.id);
  });

  it("does not show delete button when onDelete is not provided", () => {
    render(<AvailableActivityCard activity={mockActivity} onEdit={vi.fn()} />, {
      wrapper,
    });

    expect(screen.queryByLabelText("Delete activity")).not.toBeInTheDocument();
  });

  it("shows correct button title for accessibility", () => {
    render(
      <AvailableActivityCard
        activity={mockActivity}
        onAdd={vi.fn()}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.getByTitle("Add to day")).toBeInTheDocument();
  });

  it("renders drag handle when dragHandleProps are provided", () => {
    const dragHandleProps = {
      listeners: {
        onPointerDown: vi.fn(),
      } as unknown as DraggableSyntheticListeners,
      attributes: {
        "data-testid": "drag-handle",
        "aria-pressed": false,
        role: "button",
        tabIndex: 0,
      } as unknown as DraggableAttributes,
      ref: vi.fn(),
    };

    render(
      <AvailableActivityCard
        activity={mockActivity}
        dragHandleProps={dragHandleProps}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(
      screen.getByLabelText("Reorder activity: Test Activity"),
    ).toBeInTheDocument();
  });

  it("does not render energy badge if cost is 0", () => {
    const activityWithZeroCost: Activity = {
      ...mockActivity,
      energyCost: { physical: 0, social: 10, executive: 0 },
    };
    render(
      <AvailableActivityCard
        activity={activityWithZeroCost}
        onEdit={vi.fn()}
      />,
      { wrapper },
    );

    expect(screen.queryByTitle(/Physical/)).not.toBeInTheDocument();
    expect(screen.getByTitle("10 Social")).toBeInTheDocument();
    expect(screen.queryByTitle(/Executive/)).not.toBeInTheDocument();
  });
});
