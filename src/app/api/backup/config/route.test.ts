import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

describe("backup config API", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is off without a Google client ID", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    expect(await GET().json()).toEqual({ enabled: false });
  });

  it("hands out the client ID when set", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "abc.apps.googleusercontent.com");
    expect(await GET().json()).toEqual({
      enabled: true,
      clientId: "abc.apps.googleusercontent.com",
    });
  });
});
