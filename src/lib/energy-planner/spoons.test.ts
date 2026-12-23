import { describe, expect, test } from "vitest";
import { spoons, spoonsLine } from "./spoons";

describe("spoons", () => {
  test("says spoon for one and spoons otherwise", () => {
    expect(spoons(1)).toBe("1 spoon");
    expect(spoons(0)).toBe("0 spoons");
    expect(spoons(30)).toBe("30 spoons");
  });
});

describe("spoonsLine", () => {
  test("says how far over what you felt you had", () => {
    expect(spoonsLine(25, 20, "9:00")).toBe(
      "25 spoons planned. You felt you had 20 at 9:00, so this is 5 over.",
    );
  });

  test("says how many are left", () => {
    expect(spoonsLine(25, 30, "9:00")).toBe(
      "25 spoons planned. You felt you had 30 at 9:00, so 5 are left.",
    );
    expect(spoonsLine(29, 30, "9:00")).toBe(
      "29 spoons planned. You felt you had 30 at 9:00, so 1 is left.",
    );
    expect(spoonsLine(1, 1, "9:00")).toBe(
      "1 spoon planned. You felt you had 1 at 9:00, so 0 are left.",
    );
  });

  test("without a check-in, names the day's set energy", () => {
    expect(spoonsLine(10, 40, null)).toBe(
      "10 spoons planned. You have 40 set for this day, so 30 are left.",
    );
  });
});
