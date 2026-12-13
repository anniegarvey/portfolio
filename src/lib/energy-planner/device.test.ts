import { describe, expect, it } from "vitest";
import { detectDevice } from "./device";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const IPAD_AS_MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
const ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

describe("detectDevice", () => {
  it("finds an iPhone", () => {
    expect(detectDevice(IPHONE, 5)).toBe("ios");
  });

  it("finds an iPad that reports itself as a Mac", () => {
    expect(detectDevice(IPAD_AS_MAC, 5)).toBe("ios");
  });

  it("treats a Mac without a touch screen as a computer", () => {
    expect(detectDevice(IPAD_AS_MAC, 0)).toBe("desktop");
  });

  it("finds Android", () => {
    expect(detectDevice(ANDROID, 5)).toBe("android");
  });

  it("treats anything else as a computer", () => {
    expect(detectDevice(WINDOWS, 0)).toBe("desktop");
  });
});
