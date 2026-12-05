import { describe, expect, it } from "vitest";
import { pick, missingEn, dirOf } from "@/lib/i18n";
import { readLangCookie, splitLangPath, withLang } from "@/lib/i18n/url";
import { formatMoney, formatPortfolioMoney } from "@/lib/constants";

describe("bilingual platform rules", () => {
  it("keeps direct links on the same content page in both languages", () => {
    expect(withLang("/ar/projects/water-well", "en")).toBe("/en/projects/water-well");
    expect(splitLangPath("/en/projects/water-well")).toEqual({ lang: "en", rest: "/projects/water-well" });
    expect(withLang("/", "ar")).toBe("/ar");
  });
  it("does not prefix admin or authentication paths", () => {
    expect(withLang("/admin/projects/123", "en")).toBe("/admin/projects/123");
    expect(withLang("/auth", "ar")).toBe("/auth");
  });
  it("uses the public preference only, not the independent admin preference", () => {
    expect(readLangCookie("adminLang=en; lang=ar")).toBe("ar");
    expect(readLangCookie("adminLang=en")).toBeNull();
    expect(readLangCookie("lang=en")).toBe("en");
  });
  it("uses stored translations, falling back to available content without blank text", () => {
    expect(pick({ title: "بئر مياه", title_en: "Water well" }, "title", "en")).toBe("Water well");
    expect(pick({ title: "بئر مياه", title_en: " " }, "title", "en")).toBe("بئر مياه");
    expect(pick({ title: "", title_en: "Water well" }, "title", "ar")).toBe("Water well");
  });
  it("flags incomplete English content but not optional empty content", () => {
    expect(missingEn({ title: "بئر مياه", title_en: null }, ["title"])).toBe(true);
    expect(missingEn({ title: "بئر مياه", title_en: "Water well", description: null }, ["title", "description"])).toBe(false);
  });
  it("uses RTL for Arabic and LTR for English", () => {
    expect(dirOf("ar")).toBe("rtl");
    expect(dirOf("en")).toBe("ltr");
  });
  it("keeps English funding displays in SDG without changing the entered value", () => {
    expect(formatMoney(1500, "USD", "en")).toBe("1,500 SDG");
  });
  it("keeps English portfolio costs in USD without changing the entered value", () => {
    expect(formatPortfolioMoney(1500, "en")).toBe("$1,500.00");
  });
});
