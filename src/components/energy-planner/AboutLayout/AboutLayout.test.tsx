import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AboutLayout, LinkCard } from ".";

describe("AboutLayout", () => {
  it("links back to the planner from About", () => {
    render(
      <AboutLayout backTo="planner" title="About Energy Planner">
        <p>Body</p>
      </AboutLayout>,
    );
    expect(
      screen.getByRole("heading", { name: "About Energy Planner" }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Energy Planner" }),
    ).toHaveAttribute("href", "/energy-planner");
    expect(screen.getByText("Body")).toBeVisible();
  });

  it("links back to About from the pages it links to", () => {
    render(
      <AboutLayout backTo="about" title="How a day works">
        <LinkCard href="/privacy" title="Privacy">
          What stays on your device
        </LinkCard>
      </AboutLayout>,
    );
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute(
      "href",
      "/energy-planner/about",
    );
    expect(screen.getByRole("link", { name: /Privacy/ })).toHaveAttribute(
      "href",
      "/privacy",
    );
  });
});
