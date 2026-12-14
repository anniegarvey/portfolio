import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { TIPS } from "@/lib/energy-planner/tips";
import { TipCard } from ".";

function returningVisitor() {
  // Yesterday was the first visit, so today is the second
  localStorage.setItem("energy-planner-visit-count", "1");
  localStorage.setItem("energy-planner-last-visit", "2000-01-01");
  // A browser tab on a computer, where the install tip stays away
  localStorage.setItem("energy-planner-install-tip-dismissed", "true");
}

describe("TipCard", () => {
  beforeEach(() => localStorage.clear());

  it("waits until the second visit", () => {
    render(<TipCard />);
    expect(screen.queryByRole("note", { name: "Tip" })).toBeNull();
  });

  it("shows one tip with a link to try it", () => {
    returningVisitor();
    render(<TipCard />);
    expect(screen.getByText(TIPS[0].text)).toBeVisible();
    expect(
      screen.getByRole("link", { name: TIPS[0].cta?.label }),
    ).toHaveAttribute("href", TIPS[0].cta?.href);
  });

  it("moves on to the next tip", () => {
    returningVisitor();
    render(<TipCard />);
    fireEvent.click(screen.getByRole("button", { name: "Next tip" }));
    expect(screen.getByText(TIPS[1].text)).toBeVisible();
  });

  it("hides for the rest of the day", () => {
    returningVisitor();
    const { unmount } = render(<TipCard />);
    fireEvent.click(
      screen.getByRole("button", { name: "Hide tips for today" }),
    );
    expect(screen.queryByRole("note", { name: "Tip" })).toBeNull();

    unmount();
    render(<TipCard />);
    expect(screen.queryByRole("note", { name: "Tip" })).toBeNull();
  });

  it("stays off when switched off in settings", () => {
    returningVisitor();
    localStorage.setItem("energy-planner-tips", "off");
    render(<TipCard />);
    expect(screen.queryByRole("note", { name: "Tip" })).toBeNull();
  });

  it("gives way to the install tip on the visits that show it", () => {
    returningVisitor();
    localStorage.setItem("energy-planner-visit-count", "2");
    localStorage.removeItem("energy-planner-install-tip-dismissed");
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
      configurable: true,
    });
    render(<TipCard />);
    expect(screen.queryByRole("note", { name: "Tip" })).toBeNull();
  });
});
