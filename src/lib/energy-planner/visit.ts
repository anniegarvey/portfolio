import { z } from "zod";

// What the planner tells the server when it opens. Each field is a coarse
// category, so a visit can't be linked to a person or to their other visits.
export const VisitPingSchema = z.object({
  returning: z.boolean(),
  installed: z.boolean(),
  language: z
    .string()
    .regex(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/)
    .optional(),
  referrer: z
    .string()
    .max(253)
    .regex(/^[a-z0-9.-]+$/)
    .optional(),
});
export type VisitPing = z.infer<typeof VisitPingSchema>;

const BOT_PATTERN =
  /bot|crawl|spider|slurp|headless|lighthouse|python|curl|wget|httpclient|go-http|axios|node-fetch/i;

export type Device = "phone" | "tablet" | "desktop";

export function deviceFrom(userAgent: string): Device {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent)) return "tablet";
  if (/Mobi|iPhone|Android/i.test(userAgent)) return "phone";
  return "desktop";
}

// Order matters: most browsers' user agents also name Chrome and Safari.
const BROWSERS: [RegExp, string][] = [
  [/Edg\//, "edge"],
  [/OPR\/|Opera/, "opera"],
  [/SamsungBrowser/, "samsung"],
  [/Firefox|FxiOS/, "firefox"],
  [/Chrome|CriOS/, "chrome"],
  [/Safari/, "safari"],
];

export function browserFrom(userAgent: string): string {
  return BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1] ?? "other";
}

/** The log line for one planner visit. Holds no IP, user agent or ID. */
export function describeVisit(ping: VisitPing, userAgent: string) {
  return {
    event: "planner-visit",
    bot: userAgent === "" || BOT_PATTERN.test(userAgent),
    returning: ping.returning,
    installed: ping.installed,
    device: deviceFrom(userAgent),
    browser: browserFrom(userAgent),
    language: ping.language ?? "unknown",
    referrer: ping.referrer ?? "none",
  };
}

const VISITED_KEY = "energy-planner-visited";

function referrerDomain(): string | undefined {
  if (!document.referrer) return undefined;
  try {
    const { hostname } = new URL(document.referrer);
    return hostname === location.hostname ? undefined : hostname;
  } catch {
    return undefined;
  }
}

/** Builds the ping in the browser, and marks this browser as visited. */
export function collectVisitPing(): VisitPing {
  const returning = localStorage.getItem(VISITED_KEY) !== null;
  localStorage.setItem(VISITED_KEY, "1");
  return {
    returning,
    installed:
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as { standalone?: boolean }).standalone === true,
    language: navigator.language || undefined,
    referrer: referrerDomain(),
  };
}
