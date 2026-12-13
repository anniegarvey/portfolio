import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ActivityFactorFields } from ".";

describe("ActivityFactorFields", () => {
  it("renders all factor fields", () => {
    const mockOnChange = vi.fn();
    const factors = {
      initiationDifficulty: 5,
      terminationDifficulty: 5,
      isRestorative: false,
    };

    render(<ActivityFactorFields factors={factors} onChange={mockOnChange} />);

    expect(
      screen.getByLabelText("Start Difficulty (0-10)"),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/Stop Difficulty/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Restorative?")).toBeInTheDocument();
  });

  it("displays current factor values", () => {
    const mockOnChange = vi.fn();
    const factors = {
      initiationDifficulty: 7,
      terminationDifficulty: 3,
      isRestorative: true,
    };

    render(<ActivityFactorFields factors={factors} onChange={mockOnChange} />);

    expect(screen.getByLabelText("Start Difficulty (0-10)")).toHaveValue(7);
    expect(screen.getByLabelText("Restorative?")).toBeChecked();
  });

  it("displays empty inputs when values are 0", () => {
    const mockOnChange = vi.fn();
    const factors = {
      initiationDifficulty: 0,
      terminationDifficulty: 0,
      isRestorative: false,
    };

    render(<ActivityFactorFields factors={factors} onChange={mockOnChange} />);

    expect(screen.getByLabelText("Start Difficulty (0-10)")).toHaveValue(null);
  });

  it("calls onChange when initiation difficulty is updated", () => {
    const mockOnChange = vi.fn();
    const factors = {
      initiationDifficulty: 5,
      terminationDifficulty: 5,
      isRestorative: false,
    };

    render(<ActivityFactorFields factors={factors} onChange={mockOnChange} />);

    const input = screen.getByLabelText("Start Difficulty (0-10)");
    fireEvent.change(input, { target: { value: "8" } });

    expect(mockOnChange).toHaveBeenCalledWith({
      initiationDifficulty: 8,
      terminationDifficulty: 5,
      isRestorative: false,
    });
  });

  it("says what start difficulty and restorative change", () => {
    render(
      <ActivityFactorFields
        factors={{
          initiationDifficulty: 0,
          terminationDifficulty: 0,
          isRestorative: false,
        }}
        onChange={vi.fn()}
      />,
    );

    expect(
      screen.getByLabelText("Start Difficulty (0-10)"),
    ).toHaveAccessibleDescription(
      "6 or more marks it hard to start, with tips to begin.",
    );
    expect(screen.getByLabelText("Restorative?")).toHaveAccessibleDescription(
      "Gives energy back. Suggested when you're running low.",
    );
  });

  it("calls onChange when isRestorative is toggled", () => {
    const mockOnChange = vi.fn();
    const factors = {
      initiationDifficulty: 5,
      terminationDifficulty: 5,
      isRestorative: false,
    };

    render(<ActivityFactorFields factors={factors} onChange={mockOnChange} />);

    const checkbox = screen.getByLabelText("Restorative?");
    fireEvent.click(checkbox);

    expect(mockOnChange).toHaveBeenCalledWith({
      initiationDifficulty: 5,
      terminationDifficulty: 5,
      isRestorative: true,
    });
  });
});
