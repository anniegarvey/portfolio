import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Toggletip } from "./Toggletip";

const CONTENT = "Plan your day according to your energy levels.";

describe("Toggletip", () => {
  // jsdom lays nothing out, so the page is given the window's width.
  beforeEach(() => {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      window.innerWidth,
    );
  });

  it("renders the trigger button", () => {
    render(<Toggletip content={CONTENT} />);
    expect(screen.getByRole("button", { name: "About" })).toBeInTheDocument();
  });

  it("can show only its icon, keeping the label as the button's name", async () => {
    const user = userEvent.setup();
    render(<Toggletip content={CONTENT} iconOnly label="About Social" />);
    const trigger = screen.getByRole("button", { name: "About Social" });
    expect(trigger).not.toHaveTextContent("About Social");
    await user.click(trigger);
    expect(screen.getByText(CONTENT)).toBeVisible();
  });

  it("hides the popover by default", () => {
    render(<Toggletip content={CONTENT} />);
    expect(screen.getByRole("status", { hidden: true })).not.toBeVisible();
  });

  it("shows the popover when the button is clicked", async () => {
    const user = userEvent.setup();
    render(<Toggletip content={CONTENT} />);
    await user.click(screen.getByRole("button", { name: "About" }));
    expect(screen.getByRole("status")).toBeVisible();
    expect(screen.getByText(CONTENT)).toBeVisible();
  });

  it("hides the popover on a second click (toggle off)", async () => {
    const user = userEvent.setup();
    render(<Toggletip content={CONTENT} />);
    const btn = screen.getByRole("button", { name: "About" });
    await user.click(btn);
    await user.click(btn);
    expect(screen.getByRole("status", { hidden: true })).not.toBeVisible();
  });

  it("hides the popover when Escape is pressed", async () => {
    const user = userEvent.setup();
    render(<Toggletip content={CONTENT} />);
    await user.click(screen.getByRole("button", { name: "About" }));
    await user.keyboard("{Escape}");
    expect(screen.getByRole("status", { hidden: true })).not.toBeVisible();
  });

  it("hides the popover when clicking outside", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Toggletip content={CONTENT} />
        <button type="button">Outside</button>
      </div>,
    );
    await user.click(screen.getByRole("button", { name: "About" }));
    expect(screen.getByRole("status")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Outside" }));
    expect(screen.getByRole("status", { hidden: true })).not.toBeVisible();
  });

  it("sets aria-expanded correctly", async () => {
    const user = userEvent.setup();
    render(<Toggletip content={CONTENT} />);
    const btn = screen.getByRole("button", { name: "About" });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    await user.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "true");
  });

  it("has no accessibility violations when closed", async () => {
    const { container } = render(<Toggletip content={CONTENT} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations when open", async () => {
    const user = userEvent.setup();
    const { container } = render(<Toggletip content={CONTENT} />);
    await user.click(screen.getByRole("button", { name: "About" }));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("uses a custom trigger label when provided", () => {
    render(<Toggletip content={CONTENT} label="Preference hints" />);
    expect(
      screen.getByRole("button", { name: "Preference hints" }),
    ).toBeInTheDocument();
  });

  it("accepts rich content, not just plain strings", async () => {
    const user = userEvent.setup();
    render(
      <Toggletip
        content={
          <ul>
            <li>Tried crouch-low</li>
          </ul>
        }
      />,
    );
    await user.click(screen.getByRole("button", { name: "About" }));
    expect(screen.getByText("Tried crouch-low")).toBeVisible();
  });

  it("shifts the popover back on screen when it would overflow the left edge", async () => {
    const user = userEvent.setup();
    render(<Toggletip content={CONTENT} />);
    const popover = screen.getByRole("status", { hidden: true });
    vi.spyOn(popover, "getBoundingClientRect").mockReturnValue({
      left: -40,
      right: 240,
      width: 280,
      height: 60,
      top: 0,
      bottom: 60,
      x: -40,
      y: 0,
      toJSON() {},
    });

    await user.click(screen.getByRole("button", { name: "About" }));

    expect(popover.style.transform).toBe("translateX(calc(-50% + 48px))");
  });

  it("shifts the popover back on screen when it would overflow the right edge", async () => {
    const user = userEvent.setup();
    render(<Toggletip content={CONTENT} />);
    const popover = screen.getByRole("status", { hidden: true });
    const innerWidth = window.innerWidth;
    vi.spyOn(popover, "getBoundingClientRect").mockReturnValue({
      left: innerWidth - 240,
      right: innerWidth + 40,
      width: 280,
      height: 60,
      top: 0,
      bottom: 60,
      x: innerWidth - 240,
      y: 0,
      toJSON() {},
    });

    await user.click(screen.getByRole("button", { name: "About" }));

    expect(popover.style.transform).toBe("translateX(calc(-50% + -48px))");
  });

  it("lines the popover up with the trigger when asked to", async () => {
    const user = userEvent.setup();
    render(<Toggletip align="start" content={CONTENT} />);

    await user.click(screen.getByRole("button", { name: "About" }));

    expect(screen.getByRole("status")).toHaveAttribute("data-align", "start");
  });

  it("shifts a start-aligned popover back on screen without re-centring it", async () => {
    const user = userEvent.setup();
    render(<Toggletip align="start" content={CONTENT} />);
    const popover = screen.getByRole("status", { hidden: true });
    const innerWidth = window.innerWidth;
    vi.spyOn(popover, "getBoundingClientRect").mockReturnValue({
      left: innerWidth - 240,
      right: innerWidth + 40,
      width: 280,
      height: 60,
      top: 0,
      bottom: 60,
      x: innerWidth - 240,
      y: 0,
      toJSON() {},
    });

    await user.click(screen.getByRole("button", { name: "About" }));

    expect(popover.style.transform).toBe("translateX(-48px)");
  });

  // Mobile browsers widen window.innerWidth to fit content that spills past
  // the screen, including this popover, so it can't be the screen's edge.
  it("measures overflow against the page width, not a widened window", async () => {
    const user = userEvent.setup();
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      412,
    );
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(504);
    render(<Toggletip align="start" content={CONTENT} />);
    const popover = screen.getByRole("status", { hidden: true });
    vi.spyOn(popover, "getBoundingClientRect").mockReturnValue({
      left: 256,
      right: 496,
      width: 240,
      height: 87,
      top: 0,
      bottom: 87,
      x: 256,
      y: 0,
      toJSON() {},
    });

    await user.click(screen.getByRole("button", { name: "About" }));

    expect(popover.style.transform).toBe("translateX(-92px)");
  });
});
