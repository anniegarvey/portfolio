import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { EnergyTypeInfo } from ".";

const social = {
  id: "social",
  label: "Social",
  color: "#f43f5e",
  isPreset: true,
};

describe("EnergyTypeInfo", () => {
  it("shows the type's description when pressed", async () => {
    const user = userEvent.setup();
    render(<EnergyTypeInfo type={social} />);

    await user.click(screen.getByRole("button", { name: "About Social" }));

    expect(screen.getByText(/^Talking, meetings/)).toBeVisible();
  });

  it("uses a description the person wrote", async () => {
    const user = userEvent.setup();
    render(<EnergyTypeInfo type={{ ...social, description: "Phone calls" }} />);

    await user.click(screen.getByRole("button", { name: "About Social" }));

    expect(screen.getByText("Phone calls")).toBeVisible();
  });

  it("renders nothing when the type has no description", () => {
    const { container } = render(
      <EnergyTypeInfo
        type={{
          id: "creative",
          label: "Creative",
          color: "#000000",
          isPreset: false,
        }}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
