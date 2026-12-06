import { LIVE_APPS } from "@/components/Navigation/projects";

const ISSUES_API = "https://api.github.com/repos/anniegarvey/portfolio/issues";

// Match the form's maxLength so the server refuses nothing the form allows
const MAX_TITLE = 100;
const MAX_DESCRIPTION = 2000;

export type Suggestion = { title: string; description: string; from?: string };

/** Each app's GitHub label matches its slug, e.g. "/glade/…" → "glade". */
export function labelsFor(from: string | undefined) {
  const section = from?.split("/")[1];
  const app = LIVE_APPS.find((a) => a.slug === section);
  return app ? ["enhancement", app.slug] : ["enhancement"];
}

function text(value: unknown, max: number) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
}

export function parseSuggestion(input: unknown): Suggestion | null {
  if (!input || typeof input !== "object") return null;
  const { title, description, from } = input as Record<string, unknown>;
  const t = text(title, MAX_TITLE);
  const d = text(description, MAX_DESCRIPTION);
  if (!(t && d)) return null;
  return {
    title: t,
    description: d,
    from: typeof from === "string" ? from : undefined,
  };
}

export async function fileSuggestion(
  { title, description, from }: Suggestion,
  { token, fetch: fetchFn = fetch }: { token: string; fetch?: typeof fetch },
) {
  const res = await fetchFn(ISSUES_API, {
    method: "POST",
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ title, body: description, labels: labelsFor(from) }),
  });
  if (!res.ok) return null;
  const issue = (await res.json()) as { number: number; html_url: string };
  return { number: issue.number, url: issue.html_url };
}

/** Allows `limit` calls per key in each `windowMs`, counted from the first. */
export function createRateLimiter(limit: number, windowMs: number) {
  const windows = new Map<string, { start: number; count: number }>();
  return (key: string, now: number) => {
    const w = windows.get(key);
    if (!w || now - w.start >= windowMs) {
      windows.set(key, { start: now, count: 1 });
      return true;
    }
    w.count += 1;
    return w.count <= limit;
  };
}
