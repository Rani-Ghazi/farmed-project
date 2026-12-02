import { describe, expect, it } from "vitest";
import { formatMoney, formatPortfolioMoney } from "@/lib/constants";

describe("currency by section", () => {
  it("uses USD for portfolio costs without converting the entered amount", () => {
    expect(formatPortfolioMoney(1500)).toBe(
      new Intl.NumberFormat("ar-SD", { style: "currency", currency: "USD" }).format(1500),
    );
    expect(formatPortfolioMoney(null)).toBe("—");
  });
  it("keeps other project costs in Sudanese pounds", () => {
    expect(formatMoney(1500)).toBe(`${new Intl.NumberFormat("ar-SD").format(1500)} جنيه سوداني`);
  });
});