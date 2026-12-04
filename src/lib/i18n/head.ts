import { translate } from "./translate";
import type { Lang } from "./url";

type Meta = { title?: string; name?: string; property?: string; content?: string; charSet?: string };
/** Localizes only authored metadata, retaining preload links and all other head options. */
export function localizeHead<T extends { meta?: Meta[] }>(head: T, lang: Lang): T {
  const meta = (head.meta ?? []).map((m) => ({ ...m, ...(m.title ? { title: translate(lang, m.title) } : {}), ...(m.content && (m.name === "description" || m.property === "og:title" || m.property === "og:description") ? { content: translate(lang, m.content) } : {}) }));
  if (!meta.some((m) => m.property === "og:type")) meta.push({ property: "og:type", content: "website" });
  if (!meta.some((m) => m.name === "twitter:card")) meta.push({ name: "twitter:card", content: "summary_large_image" });
  return { ...head, meta };
}
