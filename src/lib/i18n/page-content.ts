import { dicts, pick } from "./index";
import type { Lang } from "./url";
export type PageContent = Record<string, { ar: string; en: string }>;
export const PAGE_CONTENT_FIELDS = [
  { key: "homeLead", label: "هندسة في خدمة المجتمع", defaults: { ar: dicts.ar.home.lead, en: dicts.en.home.lead } },
  { key: "aboutOverview", label: "نبذة عن الشركة", defaults: { ar: dicts.ar.about.overviewText, en: dicts.en.about.overviewText } },
  { key: "aboutMission", label: "رسالتنا", defaults: { ar: dicts.ar.about.missionText, en: dicts.en.about.missionText } },
  { key: "aboutVision", label: "رؤيتنا", defaults: { ar: dicts.ar.about.visionText, en: dicts.en.about.visionText } },
] as const;
export function readPageContent(value: unknown): PageContent {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: PageContent = {};
  for (const [key, row] of Object.entries(value)) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const r = row as Record<string, unknown>;
    out[key] = { ar: typeof r["ar"] === "string" ? r["ar"] : "", en: typeof r["en"] === "string" ? r["en"] : "" };
  }
  return out;
}
export function pageText(value: unknown, key: string, lang: Lang, fallback: string): string {
  const content = readPageContent(value)[key];
  return pick({ text: content?.ar, text_en: content?.en }, "text", lang) ?? fallback;
}
