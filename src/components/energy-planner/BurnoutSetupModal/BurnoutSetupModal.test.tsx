import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  createBurnoutCheckIn,
  DEFAULT_WARNING_SIGNS,
} from "@/lib/wellness/burnout";
import type { BurnoutCheckIn } from "@/lib/wellness/schema";
import { BurnoutSetupModal } from "./BurnoutSetupModal";

function setup(initial?: BurnoutCheckIn) {
  const onSave = vi.fn();
  const onClose = vi.fn();
  render(
    <BurnoutSetupModal
      initial={initial}
      isOpen
      onClose={onClose}
      onSave={onSave}
    />,
  );
  return { onSave, onClose, user: userEvent.setup() };
}

const dialog = () => screen.getByRole("dialog");
const click = (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(within(dialog()).getByRole("button", { name }));

describe("BurnoutSetupModal", () => {
  it("walks from the intro through three levels to the signs", async () => {
    const { user } = setup();
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
    expect(screen.getByText("Catch burnout earlier")).toBeInTheDocument();

    await click(user, "Get started");
    expect(screen.getByText("Daily recovery")).toBeInTheDocument();
    await click(user, "Next");
    expect(screen.getByText("Weekly recovery")).toBeInTheDocument();
    await click(user, "Next");
    expect(screen.getByText("After burnout")).toBeInTheDocument();
    await click(user, "Back");
    expect(screen.getByText("Weekly recovery")).toBeInTheDocument();
    await click(user, "Next");
    await click(user, "Next");
    expect(screen.getByText("Your warning signs")).toBeInTheDocument();
  });

  it("saves own ideas and tapped examples per level, with the default signs", async () => {
    const { user, onSave, onClose } = setup();
    await click(user, "Get started");

    await click(user, "Add example: Headphones on for the commute");
    expect(
      screen.queryByRole("button", {
        name: "Add example: Headphones on for the commute",
      }),
    ).not.toBeInTheDocument();
    await user.type(
      within(dialog()).getByRole("textbox"),
      "Stim with my fidget cube{Enter}",
    );
    await click(user, "Next");
    await click(user, "Add example: A morning with nothing planned");
    await click(user, "Next");
    await click(user, "Next");
    await click(user, "Start checking in");

    expect(onSave).toHaveBeenCalledWith({
      ...createBurnoutCheckIn(),
      levels: {
        daily: ["Headphones on for the commute", "Stim with my fidget cube"],
        weekly: ["A morning with nothing planned"],
        afterBurnout: [],
      },
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("removes an idea, and ignores blank or repeated ones", async () => {
    const { user, onSave } = setup({
      ...createBurnoutCheckIn(),
      levels: { daily: ["Tea", "Nap"], weekly: [], afterBurnout: [] },
    });
    await click(user, "Remove Tea");
    const input = within(dialog()).getByRole("textbox");
    await user.type(input, "   {Enter}");
    await user.type(input, "Nap{Enter}");
    await click(user, "Next");
    await click(user, "Next");
    await click(user, "Next");
    await click(user, "Save");
    expect(onSave.mock.calls[0][0].levels.daily).toEqual(["Nap"]);
  });

  it("skips the intro when editing", () => {
    setup(createBurnoutCheckIn());
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    expect(screen.getByText("Daily recovery")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Burnout check-in" }),
    ).toBeInTheDocument();
  });

  it("edits signs per category and the traffic light", async () => {
    const { user, onSave } = setup(createBurnoutCheckIn());
    for (let i = 0; i < 3; i++) await click(user, "Next");

    await click(user, "Remove Exhausted even after sleeping");
    const physical = within(dialog()).getByRole("textbox", {
      name: "Add to physical signs",
    });
    await user.type(physical, "Jaw clenching{Enter}");

    const amber = within(dialog()).getByLabelText("Amber from");
    await user.clear(amber);
    await user.type(amber, "3");
    const red = within(dialog()).getByLabelText("Red from");
    await user.clear(red);
    await user.type(red, "8");
    await click(user, "Save");

    const saved: BurnoutCheckIn = onSave.mock.calls[0][0];
    expect(saved.amberAt).toBe(3);
    expect(saved.redAt).toBe(8);
    expect(saved.signs).toHaveLength(DEFAULT_WARNING_SIGNS.length);
    expect(saved.signs.map((s) => s.label)).not.toContain(
      "Exhausted even after sleeping",
    );
    expect(saved.signs).toContainEqual(
      expect.objectContaining({ label: "Jaw clenching", category: "physical" }),
    );
  });

  it("closes from Cancel on the first step without saving", async () => {
    const { user, onSave, onClose } = setup();
    await click(user, "Cancel");
    expect(onClose).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("BurnoutSetupModal – saving rules", () => {
  it("keeps a turned-off check-in off when its lists are edited", async () => {
    const { user, onSave } = setup({
      ...createBurnoutCheckIn(),
      enabled: false,
    });
    for (let i = 0; i < 3; i++) await click(user, "Next");
    await click(user, "Save");
    expect(onSave.mock.calls[0][0].enabled).toBe(false);
  });

  it("keeps red above amber", async () => {
    const { user, onSave } = setup(createBurnoutCheckIn());
    for (let i = 0; i < 3; i++) await click(user, "Next");
    const amber = within(dialog()).getByLabelText("Amber from");
    await user.clear(amber);
    await user.type(amber, "12");
    await click(user, "Save");
    expect(onSave.mock.calls[0][0]).toMatchObject({ amberAt: 12, redAt: 13 });
  });
});
