import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as device from "@/lib/energy-planner/device";
import {
  INSTALL_TIP_DISMISSED_KEY,
  VISIT_COUNT_KEY,
} from "@/lib/energy-planner/installTip";
import { InstallTip } from "./InstallTip";

const tip = () =>
  screen.queryByRole("note", { name: "Add to your home screen" });

// The third day the planner is opened on
function onThirdVisit() {
  localStorage.setItem(VISIT_COUNT_KEY, "2");
  localStorage.setItem("energy-planner-last-visit", "2000-01-01");
}

function firePrompt() {
  const event = Object.assign(new Event("beforeinstallprompt"), {
    prompt: vi.fn(async () => {}),
  });
  act(() => {
    window.dispatchEvent(event);
  });
  return event;
}

describe("InstallTip", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.spyOn(device, "currentDevice").mockReturnValue("ios");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("waits until the third visit", () => {
    render(<InstallTip />);
    expect(tip()).toBeNull();
    expect(localStorage.getItem(VISIT_COUNT_KEY)).toBe("1");
  });

  it("gives iPhone steps and says why it helps", () => {
    onThirdVisit();
    render(<InstallTip />);
    expect(tip()).toHaveTextContent(/easier to remember/);
    expect(tip()).toHaveTextContent(/opens without internet/);
    expect(tip()).toHaveTextContent(/Share button, then Add to Home Screen/);
  });

  it("gives Android steps", () => {
    vi.mocked(device.currentDevice).mockReturnValue("android");
    onThirdVisit();
    render(<InstallTip />);
    expect(tip()).toHaveTextContent(/browser's menu/);
  });

  it("stays away once dismissed", () => {
    onThirdVisit();
    const { unmount } = render(<InstallTip />);
    fireEvent.click(screen.getByRole("button", { name: "No thanks" }));
    expect(tip()).toBeNull();
    expect(localStorage.getItem(INSTALL_TIP_DISMISSED_KEY)).toBe("true");

    unmount();
    render(<InstallTip />);
    expect(tip()).toBeNull();
  });

  it("doesn't show in the installed app", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    onThirdVisit();
    render(<InstallTip />);
    expect(tip()).toBeNull();
  });

  it("uses the browser's install prompt when there is one", () => {
    vi.mocked(device.currentDevice).mockReturnValue("desktop");
    onThirdVisit();
    render(<InstallTip />);
    expect(tip()).toBeNull();

    const event = firePrompt();
    fireEvent.click(screen.getByRole("button", { name: "Install" }));
    expect(event.prompt).toHaveBeenCalled();
    expect(tip()).toBeNull();
  });

  it("hides once the app is installed", () => {
    vi.mocked(device.currentDevice).mockReturnValue("android");
    onThirdVisit();
    render(<InstallTip />);
    firePrompt();
    expect(
      screen.getByRole("button", { name: "Add to home screen" }),
    ).toBeVisible();
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(tip()).toBeNull();
  });
});
