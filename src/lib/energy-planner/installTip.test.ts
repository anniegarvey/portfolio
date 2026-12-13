import { beforeEach, describe, expect, it } from "vitest";
import {
  dismissInstallTip,
  INSTALL_TIP_DISMISSED_KEY,
  isInstallTipDismissed,
  recordVisit,
  shouldShowInstallTip,
  VISIT_COUNT_KEY,
} from "./installTip";

describe("recordVisit", () => {
  beforeEach(() => localStorage.clear());

  it("counts the first visit", () => {
    expect(recordVisit("2026-12-13")).toBe(1);
    expect(localStorage.getItem(VISIT_COUNT_KEY)).toBe("1");
  });

  it("counts each day once, however often the planner opens", () => {
    recordVisit("2026-12-13");
    expect(recordVisit("2026-12-13")).toBe(1);
    expect(recordVisit("2026-12-14")).toBe(2);
    expect(recordVisit("2026-12-16")).toBe(3);
  });

  it("starts again from a broken count", () => {
    localStorage.setItem(VISIT_COUNT_KEY, "nonsense");
    expect(recordVisit("2026-12-13")).toBe(1);
  });
});

describe("dismissing the tip", () => {
  beforeEach(() => localStorage.clear());

  it("remembers that it was dismissed", () => {
    expect(isInstallTipDismissed()).toBe(false);
    dismissInstallTip();
    expect(isInstallTipDismissed()).toBe(true);
    expect(localStorage.getItem(INSTALL_TIP_DISMISSED_KEY)).toBe("true");
  });
});

describe("shouldShowInstallTip", () => {
  const base = {
    visitCount: 3,
    installed: false,
    dismissed: false,
    device: "android" as const,
    canPrompt: false,
  };

  it("shows from the third visit on a phone", () => {
    expect(shouldShowInstallTip({ ...base, visitCount: 2 })).toBe(false);
    expect(shouldShowInstallTip(base)).toBe(true);
    expect(shouldShowInstallTip({ ...base, device: "ios" })).toBe(true);
  });

  it("stays hidden in the installed app or once dismissed", () => {
    expect(shouldShowInstallTip({ ...base, installed: true })).toBe(false);
    expect(shouldShowInstallTip({ ...base, dismissed: true })).toBe(false);
  });

  it("shows on a computer only when the browser can install it", () => {
    expect(shouldShowInstallTip({ ...base, device: "desktop" })).toBe(false);
    expect(
      shouldShowInstallTip({ ...base, device: "desktop", canPrompt: true }),
    ).toBe(true);
  });
});
