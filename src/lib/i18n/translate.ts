import { ar } from "./ar";
import { en } from "./en";
import { extraEnglish } from "./extra";
import type { Lang } from "./url";

const english: Record<string, string> = { ...extraEnglish, ...en.labels.orgType, ...en.labels.state };
function pair(a: unknown, b: unknown) {
  if (typeof a === "string" && typeof b === "string") english[a] = b;
  else if (a && b && typeof a === "object" && typeof b === "object") {
    for (const key of Object.keys(a)) pair((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]);
  }
}
pair(ar, en);
english["العربية"] = "Arabic";
/** Static, authored UI translations only; no network or machine translation. */
export function translate<T>(lang: Lang, value: T): T {
  if (lang !== "en" || typeof value !== "string") return value;
  const exact = english[value];
  if (exact) return exact as T;
  const trimmed = value.trim();
  if (english[trimmed]) return value.replace(trimmed, english[trimmed]) as T;
  const requiredCore = trimmed.replace(/\s*\*$/, "");
  if (english[requiredCore]) return value.replace(requiredCore, english[requiredCore]) as T;
  // Required indicators and punctuation can be composed around a translated label.
  const core = trimmed.replace(/\s*[:*؟"]+$/, "");
  if (english[core]) return value.replace(core, english[core]) as T;
  return value;
}
