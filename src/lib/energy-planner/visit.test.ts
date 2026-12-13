import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  browserFrom,
  collectVisitPing,
  describeVisit,
  deviceFrom,
  VisitPingSchema,
} from "./visit";

const UA = {
  iphoneSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  iphoneChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1",
  androidPhone:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36",
  androidTablet:
    "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
  samsung:
    "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0 Mobile Safari/537.36",
  ipad: "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  windowsEdge:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 Edg/120.0",
  windowsChrome:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
  opera:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 OPR/105.0",
  macFirefox:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14.0; rv:121.0) Gecko/20100101 Firefox/121.0",
  googlebot:
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  headless:
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0 Safari/537.36",
  curl: "curl/8.4.0",
};

describe("VisitPingSchema", () => {
  const valid = { returning: false, installed: true };

  it("accepts the bare flags", () => {
    expect(VisitPingSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    "en",
    "en-GB",
    "zh-Hant",
    "yue",
  ])("accepts language %s", (language) => {
    expect(VisitPingSchema.safeParse({ ...valid, language }).success).toBe(
      true,
    );
  });

  it.each([
    "e",
    "english",
    "en_GB",
    "en-GB-x-private",
    "<script>",
  ])("refuses language %s", (language) => {
    expect(VisitPingSchema.safeParse({ ...valid, language }).success).toBe(
      false,
    );
  });

  it("accepts a bare referrer domain", () => {
    expect(
      VisitPingSchema.safeParse({ ...valid, referrer: "news.ycombinator.com" })
        .success,
    ).toBe(true);
  });

  it.each([
    "https://google.com/search?q=me",
    "Google.com",
    "a".repeat(254),
  ])("refuses referrer %s", (referrer) => {
    expect(VisitPingSchema.safeParse({ ...valid, referrer }).success).toBe(
      false,
    );
  });

  it("refuses missing flags", () => {
    expect(VisitPingSchema.safeParse({ returning: true }).success).toBe(false);
  });
});

describe("deviceFrom", () => {
  it.each([
    [UA.iphoneSafari, "phone"],
    [UA.androidPhone, "phone"],
    [UA.androidTablet, "tablet"],
    [UA.ipad, "tablet"],
    [UA.windowsChrome, "desktop"],
    [UA.macFirefox, "desktop"],
    ["", "desktop"],
  ])("%s is a %s", (userAgent, device) => {
    expect(deviceFrom(userAgent)).toBe(device);
  });
});

describe("browserFrom", () => {
  it.each([
    [UA.windowsEdge, "edge"],
    [UA.opera, "opera"],
    [UA.samsung, "samsung"],
    [UA.macFirefox, "firefox"],
    [UA.windowsChrome, "chrome"],
    [UA.iphoneChrome, "chrome"],
    [UA.iphoneSafari, "safari"],
    [UA.curl, "other"],
  ])("%s is %s", (userAgent, browser) => {
    expect(browserFrom(userAgent)).toBe(browser);
  });
});

describe("describeVisit", () => {
  it("describes a person's visit without identifying them", () => {
    expect(
      describeVisit(
        {
          returning: true,
          installed: true,
          language: "en-GB",
          referrer: "google.com",
        },
        UA.iphoneSafari,
      ),
    ).toEqual({
      event: "planner-visit",
      bot: false,
      returning: true,
      installed: true,
      device: "phone",
      browser: "safari",
      language: "en-GB",
      referrer: "google.com",
    });
  });

  it("fills in unknown language and no referrer", () => {
    const line = describeVisit(
      { returning: false, installed: false },
      UA.windowsChrome,
    );
    expect(line.language).toBe("unknown");
    expect(line.referrer).toBe("none");
  });

  it.each([
    UA.googlebot,
    UA.headless,
    UA.curl,
    "",
  ])("flags %s as a bot", (ua) => {
    expect(describeVisit({ returning: false, installed: false }, ua).bot).toBe(
      true,
    );
  });
});

describe("collectVisitPing", () => {
  let standalone = false;

  beforeEach(() => {
    localStorage.clear();
    standalone = false;
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: standalone })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const referrer = (value: string) =>
    vi.spyOn(document, "referrer", "get").mockReturnValue(value);

  it("is new on the first visit and returning after", () => {
    expect(collectVisitPing().returning).toBe(false);
    expect(collectVisitPing().returning).toBe(true);
  });

  it("reports the browser language", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("de-DE");
    expect(collectVisitPing().language).toBe("de-DE");
  });

  it("leaves out an empty language", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("");
    expect(collectVisitPing().language).toBeUndefined();
  });

  it("reports an installed app", () => {
    standalone = true;
    expect(collectVisitPing().installed).toBe(true);
  });

  it("reports an installed iOS home screen app", () => {
    Object.defineProperty(navigator, "standalone", {
      value: true,
      configurable: true,
    });
    expect(collectVisitPing().installed).toBe(true);
    Reflect.deleteProperty(navigator, "standalone");
    expect(collectVisitPing().installed).toBe(false);
  });

  it("keeps only the referring site's domain", () => {
    referrer("https://www.google.com/search?q=energy+planner");
    expect(collectVisitPing().referrer).toBe("www.google.com");
  });

  it("leaves out referrers from this site", () => {
    referrer(`${location.origin}/projects/energy-planner`);
    expect(collectVisitPing().referrer).toBeUndefined();
  });

  it("leaves out a missing or unreadable referrer", () => {
    referrer("");
    expect(collectVisitPing().referrer).toBeUndefined();
    referrer("not a url");
    expect(collectVisitPing().referrer).toBeUndefined();
  });
});
