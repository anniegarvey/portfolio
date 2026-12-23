import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { usePathname } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/components/ThemeProvider";
import { PointsProvider } from "@/lib/points/context";
import { Navigation } from "./Navigation";

function renderWithTheme() {
  return render(
    <PointsProvider>
      <ThemeProvider>
        <Navigation />
      </ThemeProvider>
    </PointsProvider>,
  );
}

// Mock Next.js components
vi.mock("next/image", () => ({
  default: ({ alt, ...props }: { alt: string }) => (
    // biome-ignore lint/performance/noImgElement: This is a mock component for testing
    <img alt={alt} {...props} />
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: vi.fn().mockReturnValue("/"),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

// Since Radix UI uses ResizeObserver which is not available in JSDOM,
// we might need to mock it or polyfill it if specific tests fail.
// But mostly basic interactions work without it for Dialog.
// However, Radix Dialog uses PointerCapture, which might need setup.
// Let's standardly mock ResizeObserver just in case.
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe("Navigation", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    vi.mocked(usePathname).mockReturnValue("/");
  });

  it("renders the logo with correct alt text", () => {
    renderWithTheme();
    const logo = screen.getByAltText("Annie Garvey Girl Coding");
    expect(logo).toBeInTheDocument();
  });

  it("renders desktop navigation with Projects trigger", () => {
    renderWithTheme();
    const desktopNav = screen.getByLabelText("Main navigation");
    expect(desktopNav).toBeInTheDocument();

    const { within } = require("@testing-library/dom");
    expect(
      within(desktopNav).getByRole("button", { name: /projects/i }),
    ).toBeInTheDocument();
  });

  it("Home link has aria-current=page on the home route", () => {
    renderWithTheme();
    const { within } = require("@testing-library/dom");
    const desktopNav = screen.getByLabelText("Main navigation");
    const homeLink = within(desktopNav).getByRole("link", { name: /^home$/i });
    expect(homeLink).toHaveAttribute("aria-current", "page");
  });

  it("Home link has no aria-current on other routes", () => {
    vi.mocked(usePathname).mockReturnValue("/energy-planner");
    renderWithTheme();
    const { within } = require("@testing-library/dom");
    const desktopNav = screen.getByLabelText("Main navigation");
    const homeLink = within(desktopNav).getByRole("link", { name: /^home$/i });
    expect(homeLink).not.toHaveAttribute("aria-current");
  });

  it("mobile Home link has aria-current=page on the home route", async () => {
    const user = userEvent.setup();
    renderWithTheme();

    await user.click(
      screen.getByRole("button", { name: "Toggle navigation menu" }),
    );
    const dialog = await screen.findByRole("dialog");

    const { within } = require("@testing-library/dom");
    const homeLink = within(dialog).getByRole("link", { name: /^home$/i });
    expect(homeLink).toHaveAttribute("aria-current", "page");
  });

  it("mobile Home link has no aria-current on other routes", async () => {
    vi.mocked(usePathname).mockReturnValue("/energy-planner");
    const user = userEvent.setup();
    renderWithTheme();

    await user.click(
      screen.getByRole("button", { name: "Toggle navigation menu" }),
    );
    const dialog = await screen.findByRole("dialog");

    const { within } = require("@testing-library/dom");
    const homeLink = within(dialog).getByRole("link", { name: /^home$/i });
    expect(homeLink).not.toHaveAttribute("aria-current");
  });

  it("mobile project sublink has aria-current=page on its route", async () => {
    vi.mocked(usePathname).mockReturnValue("/energy-planner");
    const user = userEvent.setup();
    renderWithTheme();

    await user.click(
      screen.getByRole("button", { name: "Toggle navigation menu" }),
    );
    const dialog = await screen.findByRole("dialog");

    const liveLink = dialog.querySelector('a[href="/energy-planner"]');
    expect(liveLink).toHaveAttribute("aria-current", "page");
  });

  it("mobile project sublinks have no aria-current on the home route", async () => {
    const user = userEvent.setup();
    renderWithTheme();

    await user.click(
      screen.getByRole("button", { name: "Toggle navigation menu" }),
    );
    const dialog = await screen.findByRole("dialog");

    const liveLink = dialog.querySelector('a[href="/energy-planner"]');
    expect(liveLink).not.toHaveAttribute("aria-current");
  });

  it("mobile menu opens with the current page's group expanded", async () => {
    vi.mocked(usePathname).mockReturnValue("/projects/bonsai");
    const user = userEvent.setup();
    renderWithTheme();

    await user.click(
      screen.getByRole("button", { name: "Toggle navigation menu" }),
    );
    const dialog = await screen.findByRole("dialog");

    expect(
      screen.getByRole("button", { name: /^case studies$/i }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /playground/i })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(dialog.querySelector('a[href="/projects/bonsai"]')).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("mobile menu expands and collapses the Neurodiversity group", async () => {
    vi.mocked(usePathname).mockReturnValue("/neurodiversity/work-boundaries");
    const user = userEvent.setup();
    renderWithTheme();

    await user.click(
      screen.getByRole("button", { name: "Toggle navigation menu" }),
    );
    const dialog = await screen.findByRole("dialog");
    const group = screen.getByRole("button", { name: "Neurodiversity" });

    expect(group).toHaveAttribute("aria-expanded", "true");
    expect(
      dialog.querySelector('a[href="/neurodiversity/work-boundaries"]'),
    ).toHaveAttribute("aria-current", "page");

    await user.click(group);
    expect(group).toHaveAttribute("aria-expanded", "false");
  });

  it("mobile menu highlights the parent app on a nested route", async () => {
    vi.mocked(usePathname).mockReturnValue("/energy-planner/wellness");
    const user = userEvent.setup();
    renderWithTheme();

    await user.click(
      screen.getByRole("button", { name: "Toggle navigation menu" }),
    );
    const dialog = await screen.findByRole("dialog");

    expect(screen.getByRole("button", { name: /playground/i })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(dialog.querySelector('a[href="/energy-planner"]')).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      dialog.querySelector('a[href="/projects/energy-planner"]'),
    ).not.toHaveAttribute("aria-current");
  });

  it("Projects trigger has aria-controls referencing the panel", () => {
    renderWithTheme();
    const trigger = screen.getByRole("button", { name: /projects/i });
    const panelId = trigger.getAttribute("aria-controls");
    expect(panelId).toBeTruthy();
    expect(document.getElementById(panelId ?? "")).toBeInTheDocument();
  });

  it("renders hamburger button", () => {
    renderWithTheme();
    const hamburgerButton = screen.getByRole("button", {
      name: "Toggle navigation menu",
    });
    expect(hamburgerButton).toBeInTheDocument();
  });

  it("opens mobile menu when hamburger button is clicked", async () => {
    const user = userEvent.setup();
    renderWithTheme();

    const hamburgerButton = screen.getByRole("button", {
      name: "Toggle navigation menu",
    });

    // Determine initial state - dialog should not be present
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Click to open
    await user.click(hamburgerButton);

    // Dialog should be present (Radix renders it in a portal, usually document.body)
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeInTheDocument();
  });

  it("closes mobile menu when close button is clicked", async () => {
    const user = userEvent.setup();
    renderWithTheme();

    // Open first
    const hamburgerButton = screen.getByRole("button", {
      name: "Toggle navigation menu",
    });
    await user.click(hamburgerButton);

    // Find close button
    const closeButton = screen.getByRole("button", {
      name: "Close navigation menu",
    });
    await user.click(closeButton);

    // Verify dialog is gone
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("closes mobile menu when a navigation link is clicked", async () => {
    const user = userEvent.setup();
    renderWithTheme();

    const hamburgerButton = screen.getByRole("button", {
      name: "Toggle navigation menu",
    });
    await user.click(hamburgerButton);

    const dialog = await screen.findByRole("dialog");

    const { within } = require("@testing-library/dom");

    const mobileNavLink = within(dialog).getByRole("link", { name: /^Home$/ });

    await user.click(mobileNavLink);

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("expands Playground section in mobile menu", async () => {
    const user = userEvent.setup();
    renderWithTheme();

    await user.click(
      screen.getByRole("button", { name: "Toggle navigation menu" }),
    );
    await screen.findByRole("dialog");

    const playgroundToggle = screen.getByRole("button", {
      name: /playground/i,
    });
    expect(playgroundToggle).toHaveAttribute("aria-expanded", "false");

    await user.click(playgroundToggle);
    expect(playgroundToggle).toHaveAttribute("aria-expanded", "true");
  });

  it("expands Projects section in mobile menu", async () => {
    const user = userEvent.setup();
    renderWithTheme();

    await user.click(
      screen.getByRole("button", { name: "Toggle navigation menu" }),
    );
    await screen.findByRole("dialog");

    const projectsToggle = screen.getByRole("button", {
      name: /^case studies$/i,
    });
    expect(projectsToggle).toHaveAttribute("aria-expanded", "false");

    await user.click(projectsToggle);
    expect(projectsToggle).toHaveAttribute("aria-expanded", "true");
  });

  it("renders a suggestion link to /suggestions in both desktop and mobile nav", () => {
    renderWithTheme();
    const links = screen.getAllByRole("link", {
      name: /suggest an improvement/i,
    });
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).toHaveAttribute("href", "/suggestions");
    }
  });

  it("tells the suggestion form which page it was opened from", () => {
    vi.mocked(usePathname).mockReturnValue("/glade");
    renderWithTheme();
    for (const link of screen.getAllByRole("link", {
      name: /suggest an improvement/i,
    })) {
      expect(link).toHaveAttribute("href", "/suggestions?from=%2Fglade");
    }
  });

  it("renders theme toggle button defaulting to system mode", () => {
    renderWithTheme();
    expect(
      screen.getAllByRole("button", { name: /Theme: System/i })[0],
    ).toBeInTheDocument();
  });

  it("cycles theme from system to light on first click", async () => {
    const user = userEvent.setup();
    renderWithTheme();

    const toggles = screen.getAllByRole("button", { name: /Theme: System/i });
    await user.click(toggles[0]);

    expect(
      screen.getAllByRole("button", { name: /Theme: Light/i })[0],
    ).toBeInTheDocument();
  });

  it("cycles theme from light to dark", async () => {
    const user = userEvent.setup();
    renderWithTheme();

    const systemToggle = screen.getAllByRole("button", {
      name: /Theme: System/i,
    })[0];
    await user.click(systemToggle);

    const lightToggle = screen.getAllByRole("button", {
      name: /Theme: Light/i,
    })[0];
    await user.click(lightToggle);

    expect(
      screen.getAllByRole("button", { name: /Theme: Dark/i })[0],
    ).toBeInTheDocument();
  });

  it("cycles theme back to system from dark", async () => {
    const user = userEvent.setup();
    renderWithTheme();

    // system → light → dark → system
    for (let i = 0; i < 3; i++) {
      const button = screen.getAllByRole("button", { name: /Theme:/i })[0];
      await user.click(button);
    }

    expect(
      screen.getAllByRole("button", { name: /Theme: System/i })[0],
    ).toBeInTheDocument();
  });
});
