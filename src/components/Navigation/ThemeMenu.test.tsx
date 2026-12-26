import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeMenu } from "./ThemeMenu";

const saved = () => JSON.parse(localStorage.getItem("colour-theme") ?? "null");

async function openMenu() {
  const user = userEvent.setup();
  render(
    <ThemeProvider>
      <ThemeMenu />
    </ThemeProvider>,
  );
  await user.click(screen.getByRole("button", { name: "Theme and colours" }));
  return user;
}

describe("ThemeMenu", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    document.getElementById("colour-theme")?.remove();
  });

  it("starts on the system theme and Violet", async () => {
    await openMenu();
    expect(screen.getByRole("radio", { name: "System" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Violet" })).toBeChecked();
    expect(
      screen.queryByRole("button", { name: /^Back to/ }),
    ).not.toBeInTheDocument();
  });

  it("switches between light, dark and system", async () => {
    const user = await openMenu();
    await user.click(screen.getByRole("radio", { name: "Dark" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    await user.click(screen.getByRole("radio", { name: "System" }));
    expect(document.documentElement).not.toHaveAttribute("data-theme");
  });

  it("picks a preset and describes it", async () => {
    const user = await openMenu();
    await user.click(screen.getByRole("radio", { name: "Cocoa" }));
    expect(screen.getByRole("radio", { name: "Cocoa" })).toBeChecked();
    expect(
      screen.getByText("Brown on cream, for less glare."),
    ).toBeInTheDocument();
    expect(saved()).toEqual({ preset: "cocoa" });
  });

  it("adjusts a preset's colours and goes back to it", async () => {
    const user = await openMenu();
    await user.click(screen.getByRole("radio", { name: "Moss" }));
    fireEvent.change(screen.getByLabelText("Main colour"), {
      target: { value: "#e0a030" },
    });
    fireEvent.change(screen.getByLabelText("Background tint"), {
      target: { value: "#ffe0a0" },
    });
    expect(saved()).toEqual({
      preset: "moss",
      main: "#e0a030",
      tint: "#ffe0a0",
    });

    await user.click(screen.getByRole("button", { name: "Back to Moss" }));
    expect(saved()).toEqual({ preset: "moss" });
  });

  it("drops adjustments when another preset is picked", async () => {
    const user = await openMenu();
    fireEvent.change(screen.getByLabelText("Main colour"), {
      target: { value: "#e0a030" },
    });
    await user.click(screen.getByRole("radio", { name: "Hush" }));
    expect(saved()).toEqual({ preset: "hush" });
  });
});
