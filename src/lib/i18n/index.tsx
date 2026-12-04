import { translate } from "./translate";
import { createContext, useContext } from "react";
import { ar, type Dict } from "./ar";
import { en } from "./en";
import type { Lang } from "./url";

export type { Lang } from "./url";
export { withLang, splitLangPath, isPublicPath } from "./url";

export const dicts: Record<Lang, Dict> = { ar, en };
export const LangContext = createContext<Lang>("ar");
export const useLang = () => useContext(LangContext);
export const useT = () => dicts[useLang()];
export const dirOf = (l: Lang): "rtl" | "ltr" => (l === "ar" ? "rtl" : "ltr");
export const localeOf = (l: Lang) => (l === "ar" ? "ar-SD" : "en-US");

/** Display label for a stored value (enum or Arabic stored text); falls back to the raw value. */
export function label(lang: Lang, group: keyof Dict["labels"], value?: string | null): string {
  if (!value) return "—";
  return dicts[lang].labels[group][value] ?? (lang === "en" ? value : dicts.ar.labels[group][value] ?? value);
}

/**
 * Bilingual DB content: reads `field` (Arabic) or `field_en` (English).
 * Falls back to the other language when the requested one is empty.
 */
export function pick<R extends object>(row: R | null | undefined, field: string, lang: Lang): string | null {
  if (!row) return null;
  const r = row as Record<string, unknown>;
  const a = typeof r[field] === "string" && (r[field] as string).trim() ? (r[field] as string) : null;
  const e = typeof r[`${field}_en`] === "string" && (r[`${field}_en`] as string).trim() ? (r[`${field}_en`] as string) : null;
  return lang === "en" ? e ?? a : a ?? e;
}

/** True when a row has Arabic content for a field but no English translation yet. */
export const missingEn = (row: object, fields: string[]) =>
  fields.some((f) => {
    const r = row as Record<string, unknown>;
    return !!(r[f] as string | null)?.toString().trim() && !(r[`${f}_en`] as string | null)?.toString().trim();
  });

export function useI18n() {
  const lang = useLang();
  return { lang, dir: dirOf(lang), tr: <T,>(value: T): T => translate(lang, value) };
}
