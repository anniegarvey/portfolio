import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Modal } from "./Modal";

const setupModal = (isOpen = true) => {
  const onClose = vi.fn();
  render(
    <Modal
      description="Test Modal Description"
      isOpen={isOpen}
      onClose={onClose}
    >
      <div>Child Content</div>
    </Modal>,
  );
  return { onClose };
};

describe("Modal", () => {
  it("renders children when open", () => {
    setupModal(true);
    expect(screen.getByText("Child Content")).toBeInTheDocument();
  });

  it("does not render children when closed", () => {
    setupModal(false);
    expect(screen.queryByText("Child Content")).not.toBeInTheDocument();
  });

  it("calls onClose when close button is clicked", () => {
    const { onClose } = setupModal(true);
    const closeButton = screen.getByLabelText("Close modal");
    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalled();
  });

  it("does not call onClose when overlay is clicked", () => {
    const { onClose } = setupModal(true);

    const content = screen.getByText("Child Content");
    const modalContent = content.parentElement;
    const modalWrapper = modalContent?.parentElement;
    const overlay = modalWrapper?.parentElement;

    if (overlay) {
      fireEvent.click(overlay);
      expect(onClose).not.toHaveBeenCalled();
    } else {
      throw new Error("Could not find overlay");
    }
  });

  it("calls onClose when Escape key is pressed", () => {
    const { onClose } = setupModal(true);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  describe("where focus goes on closing", () => {
    function Opener({
      onCloseAutoFocus,
      children = "Child Content",
    }: {
      onCloseAutoFocus?: (event: Event) => void;
      children?: ReactNode;
    }) {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)} type="button">
            Open
          </button>
          <Modal
            description="Test Modal Description"
            isOpen={open}
            onClose={() => setOpen(false)}
            onCloseAutoFocus={onCloseAutoFocus}
          >
            {children}
          </Modal>
        </>
      );
    }

    const openThenClose = async () => {
      const opener = screen.getByRole("button", { name: "Open" });
      opener.focus();
      fireEvent.click(opener);
      expect(screen.getByRole("dialog")).toContainElement(
        document.activeElement as HTMLElement,
      );
      fireEvent.click(screen.getByLabelText("Close modal"));
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      // Focus is handed back a tick after the modal has gone.
      await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
      return opener;
    };

    it("goes back to whatever opened it", async () => {
      render(<Opener />);
      expect(await openThenClose()).toHaveFocus();
    });

    it("goes back there every time, even past a field that takes focus", async () => {
      render(
        <Opener>
          {/* biome-ignore lint/a11y/noAutofocus: what the test is about */}
          <input aria-label="Name" autoFocus />
        </Opener>,
      );
      expect(await openThenClose()).toHaveFocus();
      expect(await openThenClose()).toHaveFocus();
    });

    it("is left to the caller when the caller has taken it over", async () => {
      render(<Opener onCloseAutoFocus={(event) => event.preventDefault()} />);
      expect(await openThenClose()).not.toHaveFocus();
    });
  });
});
