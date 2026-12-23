import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { usePoints } from "@/lib/points/context";
import {
  WellnessCheckContext,
  type WellnessCheckContextType,
} from "@/lib/wellness/context";
import {
  DEFAULT_WELLNESS_METRICS,
  type WellnessConfig,
  type WellnessEntry,
} from "@/lib/wellness/schema";
import { WellnessCheckCard } from "./WellnessCheckCard";

vi.mock("@/lib/points/context");

const mockAwardPoints = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  (usePoints as unknown as Mock).mockReturnValue({
    awardPoints: mockAwardPoints,
  });
});

const baseConfig = (): WellnessConfig => ({
  enabled: true,
  anchorDate: "2024-01-01",
  frequency: 1,
  unit: "weeks",
  metrics: DEFAULT_WELLNESS_METRICS,
});

function renderCard(
  overrides: Partial<WellnessCheckContextType> = {},
  props: {
    onOpenConfig?: () => void;
    onOptOut?: () => void;
    initialEntry?: import("@/lib/wellness/schema").WellnessEntry;
    onSave?: () => void;
  } = {},
) {
  const saveEntry = vi.fn().mockResolvedValue(undefined);
  const amendEntry = vi.fn().mockResolvedValue(undefined);
  const ctx: WellnessCheckContextType = {
    config: baseConfig(),
    entries: [],
    isPending: true,
    isLoading: false,
    currentPeriodEntry: undefined,
    saveEntry,
    amendEntry,
    deleteEntry: vi.fn().mockResolvedValue(undefined),
    saveConfig: vi.fn().mockResolvedValue(undefined),
    disableCheck: vi.fn().mockResolvedValue(undefined),
    enableCheck: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };

  render(
    <WellnessCheckContext.Provider value={ctx}>
      <WellnessCheckCard {...props} />
    </WellnessCheckContext.Provider>,
  );

  return { saveEntry, amendEntry, ctx };
}

describe("WellnessCheckCard", () => {
  it("explains the first check: how often it comes back and where answers go", () => {
    renderCard();
    expect(
      screen.getByText(
        "A quick check of how you've been. It comes back every week, and your answers make the trends on the Wellness page.",
      ),
    ).toBeInTheDocument();
  });

  it("says every N units when the check isn't weekly", () => {
    renderCard({ config: { ...baseConfig(), frequency: 3, unit: "days" } });
    expect(screen.getByText(/comes back every 3 days/)).toBeInTheDocument();
  });

  it("asks about the time since the last check once there's been one", () => {
    renderCard({ entries: [{} as WellnessEntry] });
    expect(
      screen.getByText("How have things been since your last check?"),
    ).toBeInTheDocument();
  });

  it("renders the metric label", () => {
    renderCard();
    expect(screen.getByText("Overall mood")).toBeInTheDocument();
  });

  it("renders 5 rating buttons for each metric", () => {
    renderCard();
    // "1 – Low", "2", "3", "4", "5 – Great"
    expect(screen.getByRole("button", { name: "1 – Low" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "3" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "4" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "5 – Great" }),
    ).toBeInTheDocument();
  });

  it("save button is disabled initially", () => {
    renderCard();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("save button enables after rating a metric", async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole("button", { name: "3" }));

    expect(screen.getByRole("button", { name: "Save" })).not.toBeDisabled();
  });

  it("pressing a rating marks it as pressed (aria-pressed)", async () => {
    const user = userEvent.setup();
    renderCard();

    const btn = screen.getByRole("button", { name: "4" });
    expect(btn).toHaveAttribute("aria-pressed", "false");

    await user.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
  });

  it("clicking save calls saveEntry with correct snapshot", async () => {
    const user = userEvent.setup();
    const { saveEntry } = renderCard();

    await user.click(screen.getByRole("button", { name: "3" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(saveEntry).toHaveBeenCalledOnce();
    expect(saveEntry).toHaveBeenCalledWith(
      { [DEFAULT_WELLNESS_METRICS[0].id]: 3 },
      "",
      [],
    );
  });

  it("does not render settings button when onOpenConfig is not provided", () => {
    renderCard();
    expect(
      screen.queryByRole("button", { name: "Configure wellness check" }),
    ).not.toBeInTheDocument();
  });

  it("renders settings button when onOpenConfig is provided", () => {
    renderCard({}, { onOpenConfig: vi.fn() });
    expect(
      screen.getByRole("button", { name: "Configure wellness check" }),
    ).toBeInTheDocument();
  });

  it("calls onOpenConfig when settings button is clicked", async () => {
    const user = userEvent.setup();
    const onOpenConfig = vi.fn();
    renderCard({}, { onOpenConfig });
    await user.click(
      screen.getByRole("button", { name: "Configure wellness check" }),
    );
    expect(onOpenConfig).toHaveBeenCalledOnce();
  });

  it("unanswered metrics get value null in the snapshot", async () => {
    const user = userEvent.setup();
    const multiMetricConfig = {
      enabled: true,
      anchorDate: "2024-01-01",
      frequency: 1,
      unit: "weeks" as const,
      metrics: [
        ...DEFAULT_WELLNESS_METRICS,
        {
          id: "b3f8d1c2-7b4e-4f9a-8c6d-1e2f3a4b5c6e",
          label: "Sleep quality",
        },
      ],
    };
    const saveEntry = vi.fn().mockResolvedValue(undefined);
    render(
      <WellnessCheckContext.Provider
        value={{
          config: multiMetricConfig,
          entries: [],
          isPending: true,
          isLoading: false,
          currentPeriodEntry: undefined,
          saveEntry,
          amendEntry: vi.fn().mockResolvedValue(undefined),
          deleteEntry: vi.fn().mockResolvedValue(undefined),
          saveConfig: vi.fn().mockResolvedValue(undefined),
          disableCheck: vi.fn().mockResolvedValue(undefined),
          enableCheck: vi.fn().mockResolvedValue(undefined),
        }}
      >
        <WellnessCheckCard />
      </WellnessCheckContext.Provider>,
    );

    // Rate only the first metric
    const ratingButtons = screen.getAllByRole("button", { name: "3" });
    await user.click(ratingButtons[0]);
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(saveEntry).toHaveBeenCalledWith(
      {
        [DEFAULT_WELLNESS_METRICS[0].id]: 3,
        "b3f8d1c2-7b4e-4f9a-8c6d-1e2f3a4b5c6e": null,
      },
      "",
      [],
    );
  });

  describe("note field", () => {
    it("is always visible and starts empty", () => {
      renderCard();
      expect(
        screen.getByRole("textbox", { name: /anything else/i }),
      ).toHaveValue("");
    });
  });

  describe("note-only entry (extended fill floor)", () => {
    it("save button remains disabled with empty note and no rating", () => {
      renderCard();
      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    });

    it("save button enables when a note is entered with no rating", async () => {
      const user = userEvent.setup();
      renderCard();

      await user.type(
        screen.getByRole("textbox", { name: /anything else/i }),
        "Feeling tired today",
      );

      expect(screen.getByRole("button", { name: "Save" })).not.toBeDisabled();
    });

    it("saveEntry is called with note and null metrics for a note-only entry", async () => {
      const user = userEvent.setup();
      const { saveEntry } = renderCard();

      await user.type(
        screen.getByRole("textbox", { name: /anything else/i }),
        "Feeling tired today",
      );
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect(saveEntry).toHaveBeenCalledOnce();
      expect(saveEntry).toHaveBeenCalledWith(
        { [DEFAULT_WELLNESS_METRICS[0].id]: null },
        "Feeling tired today",
        [],
      );
    });
  });

  describe("flat points award", () => {
    it("awards points when saving a check with a rating", async () => {
      const user = userEvent.setup();
      renderCard();

      await user.click(screen.getByRole("button", { name: "3" }));
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect(mockAwardPoints).toHaveBeenCalledOnce();
      expect(mockAwardPoints).toHaveBeenCalledWith(
        5,
        expect.any(Object),
        "for your wellness check",
      );
    });

    it("awards points when saving a note-only check", async () => {
      const user = userEvent.setup();
      renderCard();

      await user.type(
        screen.getByRole("textbox", { name: /anything else/i }),
        "Just a note",
      );
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect(mockAwardPoints).toHaveBeenCalledOnce();
      expect(mockAwardPoints).toHaveBeenCalledWith(
        5,
        expect.any(Object),
        "for your wellness check",
      );
    });

    it("awarded points amount does not vary with rating value", async () => {
      const user = userEvent.setup();
      renderCard();

      // Rate with 1 (lowest)
      await user.click(screen.getByRole("button", { name: "1 – Low" }));
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect(mockAwardPoints).toHaveBeenCalledWith(
        5,
        expect.any(Object),
        "for your wellness check",
      );
    });
  });

  it("renders an opt-out button", () => {
    renderCard();
    expect(
      screen.getByRole("button", { name: "Turn off wellness checks" }),
    ).toBeInTheDocument();
  });

  it("clicking opt-out calls disableCheck", async () => {
    const user = userEvent.setup();
    const { ctx } = renderCard();
    await user.click(
      screen.getByRole("button", { name: "Turn off wellness checks" }),
    );
    expect(ctx.disableCheck).toHaveBeenCalledOnce();
  });

  it("clicking opt-out calls onOptOut prop", async () => {
    const user = userEvent.setup();
    const onOptOut = vi.fn();
    renderCard({}, { onOptOut });
    await user.click(
      screen.getByRole("button", { name: "Turn off wellness checks" }),
    );
    expect(onOptOut).toHaveBeenCalledOnce();
  });
});

describe("amend mode (initialEntry provided)", () => {
  const existingEntry: import("@/lib/wellness/schema").WellnessEntry = {
    id: "test-entry-id",
    date: "2024-01-03",
    metrics: [
      {
        metricId: DEFAULT_WELLNESS_METRICS[0].id,
        label: "Overall mood",
        value: 4,
      },
    ],
    note: "Feeling okay",
  };

  it("pre-fills rating from the existing entry", () => {
    renderCard({}, { initialEntry: existingEntry });
    expect(screen.getByRole("button", { name: "4" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("pre-fills the note from the existing entry", () => {
    renderCard({}, { initialEntry: existingEntry });
    expect(screen.getByRole("textbox", { name: /anything else/i })).toHaveValue(
      "Feeling okay",
    );
  });

  it("save calls amendEntry instead of saveEntry", async () => {
    const user = userEvent.setup();
    const { saveEntry, amendEntry } = renderCard(
      {},
      { initialEntry: existingEntry },
    );

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(amendEntry).toHaveBeenCalledOnce();
    expect(amendEntry).toHaveBeenCalledWith(
      "test-entry-id",
      { [DEFAULT_WELLNESS_METRICS[0].id]: 4 },
      "Feeling okay",
      [],
    );
    expect(saveEntry).not.toHaveBeenCalled();
  });

  it("does not award points on amend save", async () => {
    const user = userEvent.setup();
    renderCard({}, { initialEntry: existingEntry });

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(mockAwardPoints).not.toHaveBeenCalled();
  });

  it("calls onSave after amend save", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderCard({}, { initialEntry: existingEntry, onSave });

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(onSave).toHaveBeenCalledOnce();
  });

  it("entry without note starts with an empty note", () => {
    const entryWithoutNote: import("@/lib/wellness/schema").WellnessEntry = {
      id: "test-entry-id-2",
      date: "2024-01-03",
      metrics: [
        {
          metricId: DEFAULT_WELLNESS_METRICS[0].id,
          label: "Overall mood",
          value: 2,
        },
      ],
    };
    renderCard({}, { initialEntry: entryWithoutNote });
    expect(screen.getByRole("textbox", { name: /anything else/i })).toHaveValue(
      "",
    );
  });
});

describe("burnout check-in", () => {
  const burnout: import("@/lib/wellness/schema").BurnoutCheckIn = {
    enabled: true,
    signs: [
      { id: "s1", label: "Brain fog", category: "cognitive" },
      { id: "s2", label: "Withdrawing", category: "behavioural" },
      { id: "s3", label: "Headaches", category: "physical" },
    ],
    amberAt: 2,
    redAt: 3,
    levels: {
      daily: ["Quiet room"],
      weekly: ["Lazy Sunday"],
      afterBurnout: [],
    },
  };
  const config = {
    enabled: true,
    anchorDate: "2024-01-01",
    frequency: 1,
    unit: "weeks" as const,
    metrics: DEFAULT_WELLNESS_METRICS,
    burnout,
  };

  it("shows the signs by category and starts in green with daily ideas", () => {
    renderCard({ config });
    expect(
      screen.getByRole("checkbox", { name: "Brain fog" }),
    ).not.toBeChecked();
    expect(screen.getByText("Cognitive")).toBeInTheDocument();
    expect(screen.getByText("0 of 3")).toBeInTheDocument();
    const plan = screen.getByRole("region", { name: "Recovery plan" });
    expect(plan).toHaveTextContent("Green: you're okay");
    expect(plan).toHaveTextContent("Quiet room");
  });

  it("moves to amber, then red, as signs are ticked", async () => {
    const user = userEvent.setup();
    renderCard({ config });
    const plan = screen.getByRole("region", { name: "Recovery plan" });

    await user.click(screen.getByRole("checkbox", { name: "Brain fog" }));
    await user.click(screen.getByRole("checkbox", { name: "Withdrawing" }));
    expect(screen.getByText("2 of 3")).toBeInTheDocument();
    expect(plan).toHaveTextContent("Amber: warning zone");
    expect(plan).toHaveTextContent("Lazy Sunday");

    await user.click(screen.getByRole("checkbox", { name: "Headaches" }));
    expect(plan).toHaveTextContent("Red: burnout territory");
    expect(plan).toHaveTextContent("No ideas saved for this level yet");

    await user.click(screen.getByRole("checkbox", { name: "Headaches" }));
    expect(screen.getByText("2 of 3")).toBeInTheDocument();
  });

  it("can be saved with nothing ticked, and passes the ticked ids", async () => {
    const user = userEvent.setup();
    const { saveEntry } = renderCard({ config });
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();

    await user.click(screen.getByRole("checkbox", { name: "Withdrawing" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(saveEntry).toHaveBeenCalledWith(
      { [DEFAULT_WELLNESS_METRICS[0].id]: null },
      "",
      ["s2"],
    );
  });

  it("pre-ticks the signs from the entry being edited", () => {
    renderCard(
      { config },
      {
        initialEntry: {
          id: "e1",
          date: "2024-01-02",
          metrics: [],
          burnout: { ticked: [burnout.signs[0]], outOf: 3, zone: "green" },
        },
      },
    );
    expect(screen.getByRole("checkbox", { name: "Brain fog" })).toBeChecked();
  });

  it("hides the checklist when the check-in is turned off", () => {
    renderCard({
      config: { ...config, burnout: { ...burnout, enabled: false } },
    });
    expect(
      screen.queryByRole("region", { name: "Burnout warning signs" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add a burnout check-in" }),
    ).not.toBeInTheDocument();
  });

  it("offers setup when there is no check-in yet, and saves it to the config", async () => {
    const user = userEvent.setup();
    const saveConfig = vi.fn().mockResolvedValue(undefined);
    renderCard({ saveConfig });

    await user.click(
      screen.getByRole("button", { name: "Add a burnout check-in" }),
    );
    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Get started" }),
    );
    for (let i = 0; i < 3; i++) {
      await user.click(within(dialog).getByRole("button", { name: "Next" }));
    }
    await user.click(
      within(dialog).getByRole("button", { name: "Start checking in" }),
    );

    expect(saveConfig).toHaveBeenCalledWith(
      expect.objectContaining({
        burnout: expect.objectContaining({ enabled: true, amberAt: 5 }),
      }),
    );
  });
});

it("hides the turn-off button while editing a saved check", () => {
  renderCard(
    {},
    { initialEntry: { id: "e", date: "2024-01-02", metrics: [] } },
  );
  expect(
    screen.queryByRole("button", { name: "Turn off wellness checks" }),
  ).not.toBeInTheDocument();
});
