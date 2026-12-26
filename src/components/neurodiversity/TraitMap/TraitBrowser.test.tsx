import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSearchParams } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  TraitGroup,
  TraitSummary,
} from "@/lib/neurodiversity/traitMap/explore";
import { TraitBrowser } from "./TraitBrowser";

vi.mock("next/navigation", () => ({ useSearchParams: vi.fn() }));

const NEUROTYPES = [
  { id: "adhd", name: "ADHD" },
  { id: "autism", name: "Autism" },
];

const trait = (over: Partial<TraitSummary> & { name: string }) => ({
  id: over.name.toLowerCase(),
  subtitle: "Something people do",
  kind: "trait" as const,
  status: "reviewed" as const,
  terms: [],
  neurotypes: [],
  ...over,
});

const GROUPS: TraitGroup[] = [
  {
    id: "sensory",
    name: "Sensory",
    traits: [
      trait({
        name: "Stimming",
        terms: ["fidgeting"],
        neurotypes: [{ id: "autism", name: "Autism", evidence: "diagnostic" }],
      }),
      trait({
        name: "Misophonia",
        status: "draft",
        terms: ["sound rage"],
        neurotypes: [{ id: "adhd", name: "ADHD", evidence: "reported" }],
      }),
    ],
  },
  {
    id: "thinking",
    name: "Thinking",
    traits: [trait({ name: "Patterns", kind: "overview" })],
  },
];

function setup(address = "") {
  window.history.replaceState(null, "", `/map${address}`);
  vi.mocked(useSearchParams).mockReturnValue(
    new URLSearchParams(address) as ReturnType<typeof useSearchParams>,
  );
  render(<TraitBrowser groups={GROUPS} neurotypes={NEUROTYPES} />);
  return userEvent.setup();
}

const names = () => screen.queryAllByRole("link").map((l) => l.textContent);
const searchBox = () => screen.getByRole("searchbox");
const choose = (group: string, name: string) =>
  within(screen.getByRole("group", { name: group })).getByRole("radio", {
    name,
  });

describe("TraitBrowser", () => {
  beforeEach(() => localStorage.clear());

  it("hides drafts at first, says how many, and remembers the choice", async () => {
    const user = setup();
    expect(names()).toEqual(["Stimming", "Patterns"]);
    expect(screen.getByText(/1 draft hidden/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show drafts" }));
    expect(names()).toEqual(["Stimming", "Misophonia", "Patterns"]);
    expect(screen.getByText("3 traits shown")).toBeInTheDocument();
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(localStorage.getItem("trait-map-drafts")).toBe("show");
    expect(screen.getByRole("button", { name: "Hide drafts" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Hide drafts" }));
    expect(names()).toEqual(["Stimming", "Patterns"]);
  });

  it("finds a trait by another name, and says which", async () => {
    const user = setup();
    await user.type(searchBox(), "fidget");
    expect(names()).toEqual(["Stimming"]);
    expect(screen.getByText("Also called “fidgeting”")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Thinking" })).toBeNull();
    expect(window.location.search).toBe("?query=fidget");
  });

  it("says when the only match is a hidden draft", async () => {
    const user = setup();
    await user.type(searchBox(), "sound rage");
    expect(names()).toEqual([]);
    expect(screen.getByText(/1 draft hidden/)).toBeInTheDocument();
    expect(screen.queryByText(/No traits match/)).toBeNull();
  });

  it("says when nothing matches at all, and clears the search", async () => {
    const user = setup();
    await user.type(searchBox(), "xyz");
    expect(screen.getByText(/No traits match/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Clear/ }));
    expect(names()).toEqual(["Stimming", "Patterns"]);
    expect(searchBox()).toHaveFocus();
    expect(window.location.search).toBe("");
    expect(screen.queryByRole("button", { name: /Clear/ })).toBeNull();
  });

  it("filters by neurotype and evidence", async () => {
    const user = setup();
    await user.click(choose("Linked with", "Autism"));
    expect(names()).toEqual(["Stimming"]);
    await user.click(choose("Evidence", "Research"));
    expect(names()).toEqual([]);
    expect(window.location.search).toBe("?neurotype=autism&evidence=research");
    await user.click(choose("Evidence", "Any"));
    expect(names()).toEqual(["Stimming"]);
  });

  it("starts from the address, ignoring filters that don't exist", () => {
    setup("?query=stim&neurotype=autism&evidence=vibes");
    expect(searchBox()).toHaveValue("stim");
    expect(choose("Linked with", "Autism")).toBeChecked();
    expect(choose("Evidence", "Any")).toBeChecked();
    expect(names()).toEqual(["Stimming"]);
  });
});
