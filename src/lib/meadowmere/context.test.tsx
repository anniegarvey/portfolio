import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLayoutEffect, useRef } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getTodayDateString } from "@/lib/date";
import { usePoints } from "@/lib/points/context";
import { loadPrestigeState } from "@/lib/points/prestige";
import {
  CROPS,
  EXTRA_GIFT_COST,
  EXTRA_TRIP_COSTS,
  FORAGES_PER_DAY,
  GROW_TONIC_COSTS,
  QUESTS,
  RESTART_BONUS_PER_QUEST,
  RESTART_MIN_QUESTS,
} from "./catalog";
import { MeadowmereProvider, useMeadowmere } from "./context";
import { todaysErrand } from "./errandsModule";
import { giftWorth } from "./neighboursModule";
import {
  playBuySound,
  playCollectSound,
  playErrandSound,
  playForageSound,
  playGiftSound,
  playHarvestSound,
  playQuestSound,
} from "./sounds";
import { createInitialState, loadMeadowmereState } from "./storage";

vi.mock("@/lib/points/context", () => ({
  usePoints: vi.fn(),
}));
vi.mock("./sounds");

// Real storage throughout, except where a test needs the mount load to
// return a snapshot older than what is on disk (see the reset-race test).
vi.mock("./storage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./storage")>();
  return { ...actual, loadMeadowmereState: vi.fn(actual.loadMeadowmereState) };
});

const MEADOWMERE_KEY = "meadowmere-game-state";
const TODAY = new Date().toISOString().split("T")[0];

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

function setupMockPoints(spendResult = true) {
  const mockSpend = vi.fn().mockReturnValue(spendResult);
  vi.mocked(usePoints).mockReturnValue({
    points: 200,
    spendPoints: mockSpend,
    awardPoints: vi.fn(),
    lastAward: null,
  });
  return mockSpend;
}

/** Seeds storage, marking today as advanced unless a test says otherwise. */
function seedLocalStorage(overrides?: object) {
  const merged = {
    ...createInitialState(),
    lastAdvanceDate: TODAY,
    ...overrides,
  };
  localStorage.setItem(MEADOWMERE_KEY, JSON.stringify(merged));
  return merged;
}

function readStored() {
  return JSON.parse(localStorage.getItem(MEADOWMERE_KEY) ?? "null");
}

// ─── Test Component ───────────────────────────────────────────────────────────

function MeadowmereDebug() {
  const ctx = useMeadowmere();
  const plot = ctx.state.plots[0];
  return (
    <div>
      <span data-testid="plot-count">{ctx.state.plots.length}</span>
      <span data-testid="plot-crop">{plot?.planting?.cropId ?? "empty"}</span>
      <span data-testid="watered">{plot?.planting?.wateredDays ?? "none"}</span>
      <span data-testid="parsnip-seeds">{ctx.state.seeds.parsnip ?? 0}</span>
      <span data-testid="parsnip-root">
        {ctx.state.inventory["parsnip-root"] ?? 0}
      </span>
      <span data-testid="forages">{ctx.state.foragesToday}</span>
      <span data-testid="planted">{plot?.planting?.plantedDate ?? "none"}</span>
      <span data-testid="nessa">
        {ctx.state.neighbours.nessa?.friendship ?? 0}
      </span>
      <span data-testid="completed">
        {ctx.state.completedQuestIds.join(",") || "none"}
      </span>
      <span data-testid="notice">{ctx.notice?.kind ?? "none"}</span>
      <span data-testid="last-errand">
        {ctx.state.lastErrandDate ?? "none"}
      </span>
      <span data-testid="report-days">
        {ctx.dailyReport?.daysPassed ?? "none"}
      </span>

      <button onClick={() => ctx.buySeed("parsnip")} type="button">
        buy
      </button>
      <button
        onClick={() => plot && ctx.plantSeed(plot.id, "parsnip")}
        type="button"
      >
        plant
      </button>
      <button onClick={() => plot && ctx.waterPlot(plot.id)} type="button">
        water
      </button>
      <button onClick={() => plot && ctx.harvestPlot(plot.id)} type="button">
        harvest
      </button>
      <button onClick={() => ctx.forage("hedgerow")} type="button">
        forage
      </button>
      <button onClick={() => ctx.collect("hens")} type="button">
        collect
      </button>
      <span data-testid="eggs">{ctx.state.inventory.egg ?? 0}</span>
      <button
        onClick={() => ctx.giveGift("nessa", "parsnip-root")}
        type="button"
      >
        gift
      </button>
      <button
        onClick={() => ctx.claimQuest("a-bed-for-parsnips")}
        type="button"
      >
        claim
      </button>
      <button onClick={ctx.buyExtraTrip} type="button">
        extra-trip
      </button>
      <button onClick={ctx.buyGrowTonic} type="button">
        tonic
      </button>
      <button onClick={() => ctx.buyExtraGift("nessa")} type="button">
        extra-gift
      </button>
      <button onClick={ctx.claimErrand} type="button">
        errand
      </button>
      <button onClick={ctx.clearNotice} type="button">
        clear-notice
      </button>
      <button onClick={ctx.clearDailyReport} type="button">
        clear-report
      </button>
      <button onClick={ctx.restartMeadowmere} type="button">
        restart
      </button>
      <button onClick={ctx.resetMeadowmere} type="button">
        reset
      </button>
    </div>
  );
}

/** Resets from a layout effect, so the write lands before the mount load. */
function ResetDuringMount() {
  const { resetMeadowmere } = useMeadowmere();
  const reset = useRef(false);
  useLayoutEffect(() => {
    if (reset.current) return;
    reset.current = true;
    resetMeadowmere();
  }, [resetMeadowmere]);
  return null;
}

function renderProvider() {
  return render(
    <MeadowmereProvider>
      <MeadowmereDebug />
    </MeadowmereProvider>,
  );
}

const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  setupMockPoints();
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("mount", () => {
  it("starts a fresh farm when nothing is stored", () => {
    renderProvider();

    expect(screen.getByTestId("plot-count")).toHaveTextContent("6");
    expect(screen.getByTestId("parsnip-seeds")).toHaveTextContent("6");
  });

  it("loads a stored farm", () => {
    seedLocalStorage({ seeds: { parsnip: 2 } });
    renderProvider();

    expect(screen.getByTestId("parsnip-seeds")).toHaveTextContent("2");
  });

  it("runs the daily advance and reports days away", () => {
    seedLocalStorage({ lastAdvanceDate: daysAgo(3), foragesToday: 2 });
    renderProvider();

    expect(screen.getByTestId("report-days")).toHaveTextContent("3");
    expect(screen.getByTestId("forages")).toHaveTextContent("0");
  });

  it("does not advance twice on the same day", () => {
    seedLocalStorage({ foragesToday: 1 });
    renderProvider();

    expect(screen.getByTestId("report-days")).toHaveTextContent("none");
    expect(screen.getByTestId("forages")).toHaveTextContent("1");
  });

  it("dismisses the daily report", async () => {
    seedLocalStorage({ lastAdvanceDate: daysAgo(2) });
    renderProvider();

    await click("clear-report");
    expect(screen.getByTestId("report-days")).toHaveTextContent("none");
  });
});

describe("the yard", () => {
  it("collects once a day and says so", async () => {
    seedLocalStorage({ completedQuestIds: ["room-for-two"] });
    renderProvider();

    await click("collect");
    expect(screen.getByTestId("eggs")).toHaveTextContent("2");
    expect(screen.getByTestId("notice")).toHaveTextContent("collect");
    expect(playCollectSound).toHaveBeenCalledWith("hens");

    await click("collect");
    expect(screen.getByTestId("eggs")).toHaveTextContent("2");
    expect(playCollectSound).toHaveBeenCalledOnce();
  });
});

describe("seeds and plots", () => {
  it("buys a seed with points", async () => {
    seedLocalStorage({ seeds: { parsnip: 1 } });
    const spend = setupMockPoints();
    renderProvider();

    await click("buy");
    expect(spend).toHaveBeenCalledWith(CROPS.parsnip.seedCost);
    expect(screen.getByTestId("parsnip-seeds")).toHaveTextContent("2");
    expect(playBuySound).toHaveBeenCalledOnce();
  });

  it("does not add a seed when points fall short", async () => {
    seedLocalStorage({ seeds: { parsnip: 1 } });
    setupMockPoints(false);
    renderProvider();

    await click("buy");
    expect(screen.getByTestId("parsnip-seeds")).toHaveTextContent("1");
    expect(playBuySound).not.toHaveBeenCalled();
  });

  it("plants, waters and harvests, persisting each step", async () => {
    seedLocalStorage({ seeds: { parsnip: 1 } });
    renderProvider();

    await click("plant");
    expect(screen.getByTestId("plot-crop")).toHaveTextContent("parsnip");
    expect(readStored().plots[0].planting.cropId).toBe("parsnip");

    await click("water");
    expect(screen.getByTestId("watered")).toHaveTextContent("1");

    // Watering is capped to once a day.
    await click("water");
    expect(screen.getByTestId("watered")).toHaveTextContent("1");
  });

  it("harvests a ripe planting into the larder", async () => {
    const base = createInitialState();
    seedLocalStorage({
      plots: [
        {
          ...base.plots[0],
          planting: {
            cropId: "parsnip",
            plantedDate: daysAgo(5),
            wateredDays: 1,
          },
        },
        ...base.plots.slice(1),
      ],
    });
    renderProvider();

    await click("harvest");
    expect(screen.getByTestId("parsnip-root")).toHaveTextContent("2");
    expect(screen.getByTestId("plot-crop")).toHaveTextContent("empty");
    expect(screen.getByTestId("notice")).toHaveTextContent("harvest");
    expect(playHarvestSound).toHaveBeenCalledOnce();
  });

  it("ignores a harvest on an unripe planting", async () => {
    const base = createInitialState();
    seedLocalStorage({
      plots: [
        {
          ...base.plots[0],
          planting: { cropId: "pumpkin", plantedDate: TODAY, wateredDays: 0 },
        },
        ...base.plots.slice(1),
      ],
    });
    renderProvider();

    await click("harvest");
    expect(screen.getByTestId("notice")).toHaveTextContent("none");
    expect(playHarvestSound).not.toHaveBeenCalled();
    expect(screen.getByTestId("plot-crop")).toHaveTextContent("pumpkin");
  });
});

describe("foraging", () => {
  it("spends a trip and records the find", async () => {
    seedLocalStorage();
    renderProvider();

    await click("forage");
    expect(screen.getByTestId("forages")).toHaveTextContent("1");
    expect(screen.getByTestId("notice")).toHaveTextContent("forage");
    expect(playForageSound).toHaveBeenCalledOnce();
  });

  it("does nothing once the day's trips are spent", async () => {
    seedLocalStorage({ foragesToday: FORAGES_PER_DAY });
    renderProvider();

    await click("forage");
    expect(screen.getByTestId("forages")).toHaveTextContent(
      String(FORAGES_PER_DAY),
    );
    expect(screen.getByTestId("notice")).toHaveTextContent("none");
    expect(playForageSound).not.toHaveBeenCalled();
  });
});

describe("gifting", () => {
  it("gives an item and raises friendship", async () => {
    seedLocalStorage({ inventory: { "parsnip-root": 2 } });
    renderProvider();

    await click("gift");
    expect(screen.getByTestId("nessa")).toHaveTextContent(
      String(giftWorth(true, 0)),
    );
    expect(screen.getByTestId("parsnip-root")).toHaveTextContent("1");
    expect(screen.getByTestId("notice")).toHaveTextContent("gift");
    // Nessa loves parsnips, and a first favourite isn't yet a new tier.
    expect(playGiftSound).toHaveBeenCalledWith(true, false);
  });

  it("makes the most of a gift that reaches a new friendship tier", async () => {
    seedLocalStorage({
      inventory: { "parsnip-root": 1 },
      neighbours: { nessa: { friendship: 18 } },
    });
    renderProvider();

    await click("gift");
    expect(playGiftSound).toHaveBeenCalledWith(true, true);
  });

  it("does nothing without the item", async () => {
    seedLocalStorage();
    renderProvider();

    await click("gift");
    expect(screen.getByTestId("nessa")).toHaveTextContent("0");
    expect(screen.getByTestId("notice")).toHaveTextContent("none");
    expect(playGiftSound).not.toHaveBeenCalled();
  });
});

describe("quests", () => {
  it("claims a ready quest and applies its reward", async () => {
    seedLocalStorage({ inventory: { "parsnip-root": 3 } });
    renderProvider();

    await click("claim");
    expect(screen.getByTestId("completed")).toHaveTextContent(
      "a-bed-for-parsnips",
    );
    expect(screen.getByTestId("nessa")).toHaveTextContent(
      String(QUESTS["a-bed-for-parsnips"].reward.friendship),
    );
    expect(screen.getByTestId("notice")).toHaveTextContent("quest");
    expect(playQuestSound).toHaveBeenCalledOnce();
    expect(readStored().unlockedCropIds).toContain("cornflower");
  });

  it("does nothing when the quest is not ready", async () => {
    seedLocalStorage({ inventory: { "parsnip-root": 1 } });
    renderProvider();

    await click("claim");
    expect(screen.getByTestId("completed")).toHaveTextContent("none");
    expect(playQuestSound).not.toHaveBeenCalled();
    expect(screen.getByTestId("notice")).toHaveTextContent("none");
  });
});

describe("errands", () => {
  it("hands in today's errand and says so", async () => {
    setupMockPoints();
    const today = getTodayDateString();
    const base = {
      ...createInitialState(),
      completedQuestIds: ["a-bed-for-parsnips" as const],
    };
    const errand = todaysErrand(base, today);
    if (errand === null) throw new Error("no errand");
    seedLocalStorage({
      completedQuestIds: base.completedQuestIds,
      inventory: { [errand.itemId]: errand.amount },
    });
    renderProvider();

    await click("errand");

    expect(screen.getByTestId("last-errand")).toHaveTextContent(today);
    expect(screen.getByTestId("notice")).toHaveTextContent("errand");
    expect(playErrandSound).toHaveBeenCalledOnce();
    expect(readStored().lastErrandDate).toBe(today);
  });

  it("does nothing when the errand isn't ready", async () => {
    setupMockPoints();
    seedLocalStorage({ completedQuestIds: ["a-bed-for-parsnips"] });
    renderProvider();

    await click("errand");

    expect(screen.getByTestId("last-errand")).toHaveTextContent("none");
    expect(screen.getByTestId("notice")).toHaveTextContent("none");
    expect(playErrandSound).not.toHaveBeenCalled();
  });
});

describe("notices", () => {
  it("can be cleared", async () => {
    seedLocalStorage();
    renderProvider();

    await click("forage");
    expect(screen.getByTestId("notice")).toHaveTextContent("forage");

    await click("clear-notice");
    expect(screen.getByTestId("notice")).toHaveTextContent("none");
  });
});

describe("resetMeadowmere", () => {
  it("wipes progress back to a fresh farm and persists it", async () => {
    seedLocalStorage({
      lastAdvanceDate: daysAgo(2),
      seeds: { parsnip: 1 },
      inventory: { "parsnip-root": 4 },
      neighbours: { nessa: { friendship: 30 } },
      completedQuestIds: ["a-bed-for-parsnips"],
    });
    renderProvider();
    await click("forage");
    expect(screen.getByTestId("notice")).toHaveTextContent("forage");
    expect(screen.getByTestId("report-days")).toHaveTextContent("2");

    await click("reset");

    const fresh = createInitialState();
    expect(screen.getByTestId("parsnip-seeds")).toHaveTextContent(
      String(fresh.seeds.parsnip),
    );
    expect(screen.getByTestId("parsnip-root")).toHaveTextContent("0");
    expect(screen.getByTestId("nessa")).toHaveTextContent("0");
    expect(screen.getByTestId("completed")).toHaveTextContent("none");
    expect(screen.getByTestId("forages")).toHaveTextContent("0");
    expect(screen.getByTestId("notice")).toHaveTextContent("none");
    expect(screen.getByTestId("report-days")).toHaveTextContent("none");

    const stored = readStored();
    expect(stored.inventory).toEqual({});
    expect(stored.completedQuestIds).toEqual([]);
    expect(stored.lastAdvanceDate).toBe(getTodayDateString());
  });

  it("does not let a stale mount load revert a reset that landed first", () => {
    const seeded = seedLocalStorage({
      lastAdvanceDate: daysAgo(2),
      inventory: { "parsnip-root": 4 },
      completedQuestIds: ["a-bed-for-parsnips"],
    });
    vi.mocked(loadMeadowmereState).mockReturnValueOnce(seeded);

    render(
      <MeadowmereProvider>
        <ResetDuringMount />
        <MeadowmereDebug />
      </MeadowmereProvider>,
    );

    expect(screen.getByTestId("completed")).toHaveTextContent("none");
    expect(screen.getByTestId("report-days")).toHaveTextContent("none");
    expect(readStored().completedQuestIds).toEqual([]);
    expect(readStored().inventory).toEqual({});
  });
});

describe("useMeadowmere", () => {
  it("throws outside a provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<MeadowmereDebug />)).toThrow(
      "useMeadowmere must be used within a MeadowmereProvider",
    );
  });
});

describe("extras", () => {
  it("buys back a forage trip once the day's are spent", async () => {
    seedLocalStorage({ foragesToday: FORAGES_PER_DAY });
    const spend = setupMockPoints();
    renderProvider();

    await click("extra-trip");
    expect(spend).toHaveBeenCalledWith(EXTRA_TRIP_COSTS[0]);
    expect(screen.getByTestId("forages")).toHaveTextContent(
      String(FORAGES_PER_DAY - 1),
    );
    expect(playBuySound).toHaveBeenCalled();
  });

  it("charges nothing for a trip that isn't for sale", async () => {
    seedLocalStorage({ foragesToday: 0 });
    const spend = setupMockPoints();
    renderProvider();

    await click("extra-trip");
    expect(spend).not.toHaveBeenCalled();
  });

  it("keeps the trip unbought when the points fall short", async () => {
    seedLocalStorage({ foragesToday: FORAGES_PER_DAY });
    setupMockPoints(false);
    renderProvider();

    await click("extra-trip");
    expect(screen.getByTestId("forages")).toHaveTextContent(
      String(FORAGES_PER_DAY),
    );
  });

  it("buys a grow tonic that moves a growing crop a day along", async () => {
    seedLocalStorage({
      plots: [
        {
          id: "00000000-0000-4000-8000-00000000000a",
          planting: { cropId: "parsnip", plantedDate: TODAY, wateredDays: 0 },
        },
      ],
    });
    const spend = setupMockPoints();
    renderProvider();

    await click("tonic");
    expect(spend).toHaveBeenCalledWith(GROW_TONIC_COSTS[0]);
    expect(screen.getByTestId("planted")).toHaveTextContent(daysAgo(1));
  });

  it("buys another gift for a neighbour already given one today", async () => {
    seedLocalStorage({
      inventory: { "parsnip-root": 2 },
      neighbours: {
        ...createInitialState().neighbours,
        nessa: { friendship: 0, lastGiftDate: getTodayDateString() },
      },
    });
    const spend = setupMockPoints();
    renderProvider();

    await click("extra-gift");
    expect(spend).toHaveBeenCalledWith(EXTRA_GIFT_COST);
    await click("gift");
    expect(screen.getByTestId("parsnip-root")).toHaveTextContent("1");
  });
});

describe("restart", () => {
  const halfway = Object.keys(QUESTS).slice(0, RESTART_MIN_QUESTS);

  it("banks the bonus and starts a fresh farm that remembers gifts", async () => {
    seedLocalStorage({
      completedQuestIds: halfway,
      neighbours: {
        ...createInitialState().neighbours,
        nessa: { friendship: 70, giftedItemIds: ["parsnip-root"] },
      },
    });
    renderProvider();

    await click("restart");
    expect(screen.getByTestId("completed")).toHaveTextContent("none");
    expect(screen.getByTestId("nessa")).toHaveTextContent("0");
    expect(readStored().neighbours.nessa.giftedItemIds).toEqual([
      "parsnip-root",
    ]);
    expect(loadPrestigeState().meadowmere).toEqual({
      restarts: 1,
      bonusPercent: RESTART_MIN_QUESTS * RESTART_BONUS_PER_QUEST,
    });
  });

  it("does nothing before half the quests are done", async () => {
    seedLocalStorage({ completedQuestIds: halfway.slice(1) });
    renderProvider();

    await click("restart");
    expect(screen.getByTestId("completed")).not.toHaveTextContent("none");
    expect(loadPrestigeState().meadowmere.restarts).toBe(0);
  });
});
