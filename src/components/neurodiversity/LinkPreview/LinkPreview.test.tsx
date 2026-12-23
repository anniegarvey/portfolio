// biome-ignore-all lint/correctness/useUniqueElementIds: links point at these ids
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DocHeading, Term } from "../DocParts";
import { LinkPreviewProvider, SectionLink } from "./LinkPreview";
import { previewNodes, previewTitle } from "./previewContent";

function renderDoc() {
  render(
    <LinkPreviewProvider>
      <DocHeading id="meetings" level={2}>
        Meetings
      </DocHeading>
      <p>
        See <SectionLink to="t-masking">masking</SectionLink>.
      </p>
      <DocHeading id="audio" level={3}>
        Audio
      </DocHeading>
      <p id="mics">Good mics.</p>
      <DocHeading id="sensory" level={2}>
        Sensory
      </DocHeading>
      <ul>
        <li id="walks">Daily walks</li>
      </ul>
      <dl>
        <Term id="t-masking" name="Masking">
          Hiding traits. See <SectionLink to="audio">audio</SectionLink>.
        </Term>
      </dl>
    </LinkPreviewProvider>,
  );
  return screen.getByRole("link", { name: "masking" });
}

const textOf = (id: string) =>
  previewNodes(id)
    .map((node) => node.textContent)
    .join("|");

function tap(link: HTMLElement) {
  fireEvent.pointerDown(link, { pointerType: "touch" });
  fireEvent.click(link, { detail: 1 });
}

describe("preview content", () => {
  it("shows a heading's section up to the next heading at its level", () => {
    renderDoc();
    expect(textOf("meetings")).toBe("See masking.|Audio|Good mics.");
    expect(textOf("audio")).toBe("Good mics.");
    expect(previewTitle("meetings")).toBe("Meetings");
  });

  it("shows a term's definition under its name", () => {
    renderDoc();
    expect(previewTitle("t-masking")).toBe("Masking");
    expect(previewNodes("t-masking")[0].textContent).toBe(
      "Hiding traits. See ",
    );
  });

  it("titles a paragraph or bullet with the heading above it", () => {
    renderDoc();
    expect(previewTitle("mics")).toBe("Audio");
    expect(textOf("mics")).toBe("Good mics.");
    expect(previewTitle("walks")).toBe("Sensory");
    expect(textOf("walks")).toBe("Daily walks");
  });

  it("copies neither ids nor copy-link buttons", () => {
    renderDoc();
    const holder = document.createElement("div");
    holder.append(...previewNodes("meetings"));
    expect(holder.querySelector("[id], button")).toBeNull();
  });

  it("is empty for an id that isn't on the page", () => {
    renderDoc();
    expect(previewNodes("nope")).toEqual([]);
    expect(previewTitle("nope")).toBe("");
  });
});

describe("with a mouse", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it("shows a preview after a pause and hides it after leaving", () => {
    const link = renderDoc();
    fireEvent.pointerEnter(link, { pointerType: "mouse" });
    expect(screen.queryByTestId("link-preview")).toBeNull();
    advance(250);
    expect(screen.getByTestId("link-preview")).toHaveTextContent(
      "Hiding traits.",
    );

    fireEvent.pointerLeave(link, { pointerType: "mouse" });
    advance(350);
    expect(screen.queryByTestId("link-preview")).toBeNull();
  });

  it("stays while the pointer is on the preview", () => {
    const link = renderDoc();
    fireEvent.pointerEnter(link, { pointerType: "mouse" });
    advance(250);
    const preview = screen.getByTestId("link-preview");
    fireEvent.pointerLeave(link, { pointerType: "mouse" });
    fireEvent.pointerEnter(preview);
    advance(1000);
    expect(preview).toBeInTheDocument();
    fireEvent.pointerLeave(preview);
    advance(350);
    expect(preview).not.toBeInTheDocument();
  });

  it("keeps the preview out of the tab order and hides it on Escape", () => {
    const link = renderDoc();
    fireEvent.pointerEnter(link, { pointerType: "mouse" });
    advance(250);
    const preview = screen.getByTestId("link-preview");
    expect(preview).toHaveAttribute("aria-hidden", "true");
    for (const inner of preview.querySelectorAll("a")) {
      expect(inner).toHaveAttribute("tabindex", "-1");
    }
    fireEvent.keyDown(document, { key: "Escape" });
    expect(preview).not.toBeInTheDocument();
  });

  it("follows the link on click instead of opening the sheet", () => {
    const link = renderDoc();
    fireEvent.pointerDown(link, { pointerType: "mouse" });
    expect(fireEvent.click(link, { detail: 1 })).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("on touch", () => {
  beforeEach(() => {
    window.location.hash = "";
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("opens a sheet, and a link inside it previews in place", async () => {
    const user = userEvent.setup();
    tap(renderDoc());
    const sheet = screen.getByRole("dialog", { name: "Masking" });
    expect(sheet).toHaveTextContent("Hiding traits.");

    await user.click(screen.getByRole("link", { name: "audio" }));
    expect(screen.getByRole("dialog", { name: "Audio" })).toHaveTextContent(
      "Good mics.",
    );
  });

  it("jumps to the section and moves focus there", async () => {
    const user = userEvent.setup();
    tap(renderDoc());
    await user.click(screen.getByRole("button", { name: "Go to section" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    await vi.waitFor(() => expect(window.location.hash).toBe("#t-masking"));
    expect(document.getElementById("t-masking")).toHaveFocus();
  });

  it("jumps again to a section that is already in the address", async () => {
    window.location.hash = "t-masking";
    const user = userEvent.setup();
    tap(renderDoc());
    await user.click(screen.getByRole("button", { name: "Go to section" }));
    await vi.waitFor(() =>
      expect(Element.prototype.scrollIntoView).toHaveBeenCalled(),
    );
  });

  it("returns focus to the link when closed", async () => {
    const user = userEvent.setup();
    const link = renderDoc();
    tap(link);
    await user.click(screen.getByRole("button", { name: "Close preview" }));
    await vi.waitFor(() => expect(link).toHaveFocus());
    expect(window.location.hash).toBe("");
  });

  it("lets a keyboard or screen reader follow the link straight away", () => {
    const link = renderDoc();
    fireEvent.pointerDown(link, { pointerType: "touch" });
    fireEvent.click(link, { detail: 0 });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
