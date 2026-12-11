import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HardToStartSettings } from "./HardToStartSettings";

describe("HardToStartSettings", () => {
  const settings = { windowDays: 60, threshold: 7 };

  it("shows the current threshold and window", () => {
    render(<HardToStartSettings onChange={vi.fn()} settings={settings} />);
    expect(screen.getByLabelText("Put off on")).toHaveValue(7);
    expect(screen.getByLabelText("days in the last")).toHaveValue(60);
  });

  it("saves both numbers when a field loses focus, not while typing", () => {
    const onChange = vi.fn();
    render(<HardToStartSettings onChange={onChange} settings={settings} />);
    const threshold = screen.getByLabelText("Put off on");
    fireEvent.change(threshold, { target: { value: "10" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(threshold);
    expect(onChange).toHaveBeenCalledWith({ threshold: 10, windowDays: 60 });

    const windowDays = screen.getByLabelText("days in the last");
    fireEvent.change(windowDays, { target: { value: "30" } });
    fireEvent.blur(windowDays);
    expect(onChange).toHaveBeenLastCalledWith({
      threshold: 10,
      windowDays: 30,
    });
  });

  it("shows new settings when they change", () => {
    const { rerender } = render(
      <HardToStartSettings onChange={vi.fn()} settings={settings} />,
    );
    rerender(
      <HardToStartSettings
        onChange={vi.fn()}
        settings={{ windowDays: 14, threshold: 3 }}
      />,
    );
    expect(screen.getByLabelText("Put off on")).toHaveValue(3);
    expect(screen.getByLabelText("days in the last")).toHaveValue(14);
  });
});
