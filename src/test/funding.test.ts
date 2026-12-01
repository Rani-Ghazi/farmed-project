import { describe, expect, it } from "vitest";
import { computeFunding } from "@/lib/funding";

describe("computeFunding", () => {
  it("is 0% with no contributions", () => {
    expect(computeFunding(1000, 0).percent).toBe(0);
  });
  it("shows partial percentage and remaining", () => {
    const f = computeFunding(1000, 500);
    expect(f.percent).toBe(50);
    expect(f.remaining).toBe(500);
    expect(f.complete).toBe(false);
  });
  it("caps the bar at 100% when over-funded", () => {
    const f = computeFunding(1000, 1500);
    expect(f.barPercent).toBe(100);
    expect(f.remaining).toBe(0);
    expect(f.complete).toBe(true);
  });
});
