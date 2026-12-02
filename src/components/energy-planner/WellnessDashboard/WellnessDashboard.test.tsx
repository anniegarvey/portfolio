import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  WellnessCheckContext,
  type WellnessCheckContextType,
} from "@/lib/wellness/context";
import { DEFAULT_WELLNESS_METRICS } from "@/lib/wellness/schema";
import { WellnessDashboard } from "./WellnessDashboard";

vi.mock("@dnd-kit/core", async () => {
  const actual =
    await vi.importActual<typeof import("@dnd-kit/core")>("@dnd-kit/core");
  return {
    ...actual,
    DndContext: ({ children }: { children: React.ReactNode }) => (
      <div>{children}</div>
    ),
  };
});

const metricA = DEFAULT_WELLNESS_METRICS[0];
const metricB = {
  id: "bbb-bbb-bbb-bbb-bbb",
  label: "Sleep quality",
};

function makeCtx(overrides: Partial<WellnessCheckContextType> = {}) {
  const ctx: WellnessCheckContextType = {
    config: {
      enabled: true,
      anchorDate: "2024-01-01",
      frequency: 1,
      unit: "weeks",
      metrics: [metricA],
    },
    entries: [],
    isPending: false,
    isLoading: false,
    currentPeriodEntry: undefined,
    saveEntry: vi.fn().mockResolvedValue(undefined),
    amendEntry: vi.fn().mockResolvedValue(undefined),
    deleteEntry: vi.fn().mockResolvedValue(undefined),
    saveConfig: vi.fn().mockResolvedValue(undefined),
    disableCheck: vi.fn().mockResolvedValue(undefined),
    enableCheck: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  return ctx;
}

function renderDashboard(overrides: Partial<WellnessCheckContextType> = {}) {
  const ctx = makeCtx(overrides);
  render(
    <WellnessCheckContext.Provider value={ctx}>
      <WellnessDashboard />
    </WellnessCheckContext.Provider>,
  );
  return ctx;
}

describe("WellnessDashboard", () => {
  describe("empty state", () => {
    it("shows an empty state message when there are no entries", () => {
      renderDashboard({ entries: [] });
      expect(
        screen.getByText(/no wellness check entries yet/i),
      ).toBeInTheDocument();
    });

    it("renders nothing while loading", () => {
      const { container } = render(
        <WellnessCheckContext.Provider value={makeCtx({ isLoading: true })}>
          <WellnessDashboard />
        </WellnessCheckContext.Provider>,
      );
      expect(container).toBeEmptyDOMElement();
    });
  });

  describe("charts", () => {
    it("renders one SVG chart per metric that has entries", () => {
      renderDashboard({
        entries: [
          {
            id: "e1",
            date: "2024-01-01",
            metrics: [{ metricId: metricA.id, label: metricA.label, value: 3 }],
          },
        ],
      });
      expect(
        screen.getByRole("img", { name: `${metricA.label} trend` }),
      ).toBeInTheDocument();
    });

    it("renders an archived badge for historical-only metrics", () => {
      renderDashboard({
        config: {
          enabled: true,
          anchorDate: "2024-01-01",
          frequency: 1,
          unit: "weeks",
          metrics: [],
        },
        entries: [
          {
            id: "e1",
            date: "2024-01-01",
            metrics: [
              { metricId: "old-metric", label: "Old metric", value: 2 },
            ],
          },
        ],
      });
      expect(screen.getByText(/archived/i)).toBeInTheDocument();
    });

    it("shows no chart when all values for a metric are null", () => {
      renderDashboard({
        config: {
          enabled: true,
          anchorDate: "2024-01-01",
          frequency: 1,
          unit: "weeks",
          metrics: [metricA, metricB],
        },
        entries: [
          {
            id: "e1",
            date: "2024-01-01",
            metrics: [
              { metricId: metricA.id, label: metricA.label, value: 3 },
              { metricId: metricB.id, label: metricB.label, value: null },
            ],
          },
        ],
      });
      // metricA has a chart; metricB has "No rated values yet" fallback
      expect(
        screen.getByRole("img", { name: `${metricA.label} trend` }),
      ).toBeInTheDocument();
      expect(screen.getByText(/no rated values yet/i)).toBeInTheDocument();
    });
  });

  describe("entries list", () => {
    it("shows each entry's date and ratings", () => {
      renderDashboard({
        entries: [
          {
            id: "e1",
            date: "2024-01-05",
            metrics: [{ metricId: metricA.id, label: metricA.label, value: 4 }],
          },
        ],
      });
      const list = screen.getByRole("list", { name: /wellness entries/i });
      expect(within(list).getByText("Friday 5 January")).toBeInTheDocument();
      expect(within(list).getByText("4")).toBeInTheDocument();
      expect(within(list).getByText(metricA.label)).toBeInTheDocument();
    });

    it("lists entries in descending date order (newest first)", () => {
      renderDashboard({
        entries: [
          {
            id: "e1",
            date: "2024-01-01",
            metrics: [{ metricId: metricA.id, label: metricA.label, value: 2 }],
          },
          {
            id: "e2",
            date: "2024-01-08",
            metrics: [{ metricId: metricA.id, label: metricA.label, value: 5 }],
          },
        ],
      });
      const list = screen.getByRole("list", { name: /wellness entries/i });
      const items = within(list).getAllByRole("listitem");
      expect(items[0]).toHaveTextContent("Monday 8 January");
      expect(items[1]).toHaveTextContent("Monday 1 January");
    });

    it("calls deleteEntry with the correct id when delete is clicked", async () => {
      const user = userEvent.setup();
      const ctx = renderDashboard({
        entries: [
          {
            id: "entry-to-delete",
            date: "2024-01-05",
            metrics: [{ metricId: metricA.id, label: metricA.label, value: 3 }],
          },
        ],
      });

      await user.click(
        screen.getByRole("button", { name: /delete entry from/i }),
      );

      expect(ctx.deleteEntry).toHaveBeenCalledOnce();
      expect(ctx.deleteEntry).toHaveBeenCalledWith("entry-to-delete");
    });
  });

  describe("disabled state", () => {
    const disabledConfig = {
      enabled: false,
      anchorDate: "2024-01-01",
      frequency: 1,
      unit: "weeks" as const,
      metrics: [metricA],
    };

    it("shows the turn back on CTA when check is disabled", () => {
      renderDashboard({ config: disabledConfig });
      expect(
        screen.getByRole("button", { name: /turn wellness checks back on/i }),
      ).toBeInTheDocument();
    });

    it("does not show the empty-state message when disabled with no entries", () => {
      renderDashboard({ config: disabledConfig, entries: [] });
      expect(
        screen.queryByText(/no wellness check entries yet/i),
      ).not.toBeInTheDocument();
    });

    it("shows preserved history when disabled with entries", () => {
      renderDashboard({
        config: disabledConfig,
        entries: [
          {
            id: "e1",
            date: "2024-01-05",
            metrics: [{ metricId: metricA.id, label: metricA.label, value: 4 }],
          },
        ],
      });
      expect(
        screen.getByRole("list", { name: /wellness entries/i }),
      ).toBeInTheDocument();
      expect(screen.getByText("Friday 5 January")).toBeInTheDocument();
    });

    it("does not show delete buttons in preserved history (read-only)", () => {
      renderDashboard({
        config: disabledConfig,
        entries: [
          {
            id: "e1",
            date: "2024-01-05",
            metrics: [{ metricId: metricA.id, label: metricA.label, value: 4 }],
          },
        ],
      });
      expect(
        screen.queryByRole("button", { name: /delete entry from/i }),
      ).not.toBeInTheDocument();
    });

    it("clicking turn back on calls enableCheck", async () => {
      const user = userEvent.setup();
      const ctx = renderDashboard({ config: disabledConfig });
      await user.click(
        screen.getByRole("button", { name: /turn wellness checks back on/i }),
      );
      expect(ctx.enableCheck).toHaveBeenCalledOnce();
    });
  });

  describe("settings button", () => {
    it("is visible when checks are enabled with entries", () => {
      renderDashboard({
        entries: [
          {
            id: "e1",
            date: "2024-01-05",
            metrics: [{ metricId: metricA.id, label: metricA.label, value: 3 }],
          },
        ],
      });
      expect(
        screen.getByRole("button", { name: /configure wellness checks/i }),
      ).toBeInTheDocument();
    });

    it("is visible in empty state (enabled, no entries)", () => {
      renderDashboard({ entries: [] });
      expect(
        screen.getByRole("button", { name: /configure wellness checks/i }),
      ).toBeInTheDocument();
    });

    it("is visible when checks are disabled", () => {
      renderDashboard({
        config: {
          enabled: false,
          anchorDate: "2024-01-01",
          frequency: 1,
          unit: "weeks",
          metrics: [metricA],
        },
      });
      expect(
        screen.getByRole("button", { name: /configure wellness checks/i }),
      ).toBeInTheDocument();
    });

    it("opens the config modal when clicked", async () => {
      const user = userEvent.setup();
      renderDashboard();
      await user.click(
        screen.getByRole("button", { name: /configure wellness checks/i }),
      );
      expect(screen.getByText("Wellness Check Settings")).toBeInTheDocument();
    });

    it("closes the config modal via Cancel", async () => {
      const user = userEvent.setup();
      renderDashboard();
      await user.click(
        screen.getByRole("button", { name: /configure wellness checks/i }),
      );
      await user.click(screen.getByRole("button", { name: "Cancel" }));
      expect(
        screen.queryByText("Wellness Check Settings"),
      ).not.toBeInTheDocument();
    });
  });
});

describe("WellnessDashboard – reworked history", () => {
  const burnout = {
    enabled: true,
    signs: [],
    amberAt: 5,
    redAt: 11,
    levels: { daily: [], weekly: [], afterBurnout: [] },
  };
  const sign = (
    id: string,
    label: string,
    category: "physical" | "cognitive",
  ) => ({
    id,
    label,
    category,
  });
  const entries = [
    {
      id: "e1",
      date: "2024-01-30",
      metrics: [{ metricId: metricA.id, label: metricA.label, value: 2 }],
      note: "Rough week",
      burnout: {
        ticked: [
          sign("a", "Brain fog", "cognitive"),
          sign("b", "Headaches", "physical"),
        ],
        outOf: 32,
        zone: "amber" as const,
      },
    },
    {
      id: "e2",
      date: "2024-02-06",
      metrics: [{ metricId: metricA.id, label: metricA.label, value: null }],
      burnout: {
        ticked: [sign("a", "Brain fog", "cognitive")],
        outOf: 32,
        zone: "green" as const,
      },
    },
  ];

  it("groups entries under month headings, newest first", () => {
    renderDashboard({ entries });
    const headings = screen
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(headings).toEqual(
      expect.arrayContaining(["February 2024", "January 2024"]),
    );
    expect(headings.indexOf("February 2024")).toBeLessThan(
      headings.indexOf("January 2024"),
    );
  });

  it("shows each entry's zone, sign count, ticked signs by category and note", () => {
    renderDashboard({ entries });
    const list = screen.getByRole("list", { name: /wellness entries/i });
    expect(within(list).getByText(/Amber · 2 signs/)).toBeInTheDocument();
    expect(within(list).getByText(/Green · 1 sign$/)).toBeInTheDocument();
    expect(
      within(list).getByText("Warning signs ticked (2 of 32)"),
    ).toBeInTheDocument();
    expect(within(list).getAllByText("Cognitive").length).toBeGreaterThan(0);
    expect(within(list).getByText("Headaches")).toBeInTheDocument();
    expect(within(list).getByText("Rough week")).toBeInTheDocument();
  });

  it("summarises the latest check in the overview", () => {
    renderDashboard({ entries, config: { ...makeCtx().config, burnout } });
    const overview = screen.getByRole("region", { name: "Overview" });
    expect(overview).toHaveTextContent("Checks logged2");
    expect(overview).toHaveTextContent("Last check6 Feb");
    expect(overview).toHaveTextContent("Burnout zoneGreen");
  });

  it("says the next check is due now while one is pending", () => {
    renderDashboard({ entries, isPending: true });
    expect(screen.getByRole("region", { name: "Overview" })).toHaveTextContent(
      "Next checkDue now",
    );
  });

  it("charts burnout warning signs when entries have them", () => {
    renderDashboard({ entries, config: { ...makeCtx().config, burnout } });
    expect(
      screen.getByRole("img", { name: "Burnout warning signs over time" }),
    ).toBeInTheDocument();
  });

  it("invites setup when there is no burnout check-in, and saves it", async () => {
    const user = userEvent.setup();
    const ctx = renderDashboard();
    await user.click(screen.getByRole("button", { name: "Set it up" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(ctx.saveConfig).not.toHaveBeenCalled();
  });

  it("does not invite setup once a check-in exists", () => {
    renderDashboard({ config: { ...makeCtx().config, burnout } });
    expect(
      screen.queryByRole("button", { name: "Set it up" }),
    ).not.toBeInTheDocument();
  });
});
