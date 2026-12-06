import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SuggestionForm } from "./SuggestionForm";

const fetchMock = vi.fn();

function filed(number = 12) {
  fetchMock.mockImplementation(async () =>
    Response.json(
      {
        number,
        url: `https://github.com/anniegarvey/portfolio/issues/${number}`,
      },
      { status: 201 },
    ),
  );
}

async function fillAndSend(from?: string) {
  const user = userEvent.setup();
  render(<SuggestionForm from={from} />);
  await user.type(screen.getByLabelText(/title/i), "Add dark mode");
  await user.type(
    screen.getByLabelText(/description/i),
    "It would be great to have a dark theme.",
  );
  await user.click(screen.getByRole("button", { name: /send suggestion/i }));
  return user;
}

describe("SuggestionForm", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(window, "open");
    filed();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    fetchMock.mockReset();
  });

  it("disables submit until both fields have content", async () => {
    const user = userEvent.setup();
    render(<SuggestionForm />);

    const submit = screen.getByRole("button", { name: /send suggestion/i });
    expect(submit).toBeDisabled();

    await user.type(screen.getByLabelText(/title/i), "Add dark mode");
    expect(submit).toBeDisabled();

    await user.type(screen.getByLabelText(/description/i), "Please.");
    expect(submit).toBeEnabled();
  });

  it("files the suggestion from the site without leaving the page", async () => {
    await fillAndSend("/glade");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/suggestions");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      title: "Add dark mode",
      description: "It would be great to have a dark theme.",
      from: "/glade",
      website: "",
    });
    expect(window.open).not.toHaveBeenCalled();
  });

  it("confirms with a link to the new issue and clears the form", async () => {
    await fillAndSend();

    expect(await screen.findByRole("status")).toHaveTextContent(
      /thanks! it's issue #12/i,
    );
    expect(screen.getByRole("link", { name: /#12/ })).toHaveAttribute(
      "href",
      "https://github.com/anniegarvey/portfolio/issues/12",
    );
    expect(screen.getByLabelText(/title/i)).toHaveValue("");
    expect(screen.getByLabelText(/description/i)).toHaveValue("");
  });

  it("shows the server's error and keeps what was written", async () => {
    fetchMock.mockImplementation(async () =>
      Response.json({ error: "Too many suggestions." }, { status: 429 }),
    );
    await fillAndSend();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many suggestions.",
    );
    expect(screen.getByLabelText(/title/i)).toHaveValue("Add dark mode");
  });

  it("explains when the network fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    await fillAndSend();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /couldn't send/i,
    );
  });
});
