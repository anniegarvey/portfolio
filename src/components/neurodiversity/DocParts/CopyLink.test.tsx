// biome-ignore-all lint/correctness/useUniqueElementIds: the copied link contains this id
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CopyLink } from "./CopyLink";

const writeText = vi.fn();

async function press() {
  render(<CopyLink id="t-masking" name="Masking" />);
  await act(async () => {
    fireEvent.click(
      screen.getByRole("button", { name: "Copy link to Masking" }),
    );
  });
}

describe("CopyLink", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.location.hash = "";
    writeText.mockReset();
    vi.stubGlobal("navigator", { clipboard: { writeText } });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("copies the link and says so for a moment", async () => {
    writeText.mockResolvedValue(undefined);
    await press();
    expect(writeText).toHaveBeenCalledWith(
      expect.stringMatching(/#t-masking$/),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Link copied");
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("puts the link in the address bar when copying isn't allowed", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    await press();
    expect(window.location.hash).toBe("#t-masking");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
