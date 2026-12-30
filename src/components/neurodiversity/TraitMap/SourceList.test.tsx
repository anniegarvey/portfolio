import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { SourceList } from "./SourceList";

it("links each source, and the traits that use it", () => {
  render(
    <SourceList
      groups={[
        {
          type: "peer-reviewed",
          name: "Research",
          sources: [
            {
              id: "a",
              citation: "Paper A",
              url: "https://example.com/a",
              type: "peer-reviewed",
              traits: [
                { id: "humming", name: "Humming" },
                { id: "whistling", name: "Whistling" },
              ],
            },
            {
              id: "b",
              citation: "Book B",
              type: "peer-reviewed",
              traits: [{ id: "humming", name: "Humming" }],
            },
          ],
        },
      ]}
    />,
  );
  const group = screen.getByRole("region", { name: "Research (2)" });
  const [paper, book] = within(group).getAllByRole("listitem");
  expect(paper).toHaveTextContent("Used in Humming, Whistling");
  expect(within(paper).getByRole("link", { name: "Paper A" })).toHaveAttribute(
    "href",
    "https://example.com/a",
  );
  expect(
    within(paper).getByRole("link", { name: "Whistling" }),
  ).toHaveAttribute("href", "/neurodiversity/trait-map/whistling");
  expect(book).toHaveTextContent("Book B");
  expect(within(book).queryByRole("link", { name: "Book B" })).toBeNull();
});
