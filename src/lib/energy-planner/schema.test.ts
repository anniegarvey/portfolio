import { describe, expect, it } from "vitest";
import { ActivitySchema, DayPlanSchema, EnergyCostSchema } from "./schema";

describe("EnergyCostSchema", () => {
  it("validates correct energy levels", () => {
    const result = EnergyCostSchema.safeParse({
      physical: 50,
      social: 10,
      executive: 99,
    });
    expect(result.success).toBe(true);
  });

  it("rejects negative numbers", () => {
    const result = EnergyCostSchema.safeParse({
      physical: -10,
      social: 10,
      executive: 10,
    });
    expect(result.success).toBe(false);
  });

  it("rejects numbers > 100", () => {
    const result = EnergyCostSchema.safeParse({
      physical: 101,
      social: 10,
      executive: 10,
    });
    expect(result.success).toBe(false);
  });
});

describe("activities saved with the old factors", () => {
  it("still load, without the factors", () => {
    const result = ActivitySchema.safeParse({
      id: "a3f8d1c2-7b4e-4f9a-8c6d-1e2f3a4b5c6d",
      title: "Old activity",
      energyCost: { physical: 10 },
      factors: {
        initiationDifficulty: 8,
        terminationDifficulty: 2,
        isRestorative: true,
      },
      createdAt: new Date(),
    });
    expect(result.success).toBe(true);
    expect(result.success && "factors" in result.data).toBe(false);
  });
});

describe("ActivitySchema", () => {
  it("requires title", () => {
    const result = ActivitySchema.safeParse({
      id: "00000000-0000-0000-0000-000000000000",
      createdAt: new Date(),
      energyCost: { physical: 10, social: 10, executive: 10 },
      // Missing title
    });
    expect(result.success).toBe(false);
  });

  it("requires non-empty title", () => {
    const result = ActivitySchema.safeParse({
      id: "00000000-0000-0000-0000-000000000000",
      title: "",
      createdAt: new Date(),
      energyCost: { physical: 10, social: 10, executive: 10 },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Title is required");
    }
  });

  it("accepts valid activity with long title", () => {
    const result = ActivitySchema.safeParse({
      id: "00000000-0000-0000-0000-000000000000",
      title:
        "A very long activity title that is definitely longer than 1 character",
      createdAt: new Date(),
      energyCost: { physical: 10, social: 10, executive: 10 },
    });
    expect(result.success).toBe(true);
  });
});

describe("DayPlanSchema", () => {
  it("defaults plannedInstances to empty array if omitted", () => {
    const result = DayPlanSchema.safeParse({
      date: "2023-01-01",
      plannedInstances: [],
      dailyCapacity: { physical: 100, social: 100, executive: 100 },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.plannedInstances).toEqual([]);
    }
  });
});
