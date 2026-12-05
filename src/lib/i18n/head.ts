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

export function adminHead(title: string, lang: Lang) {
  const localized = translate(lang, title);
  const brand = lang === "en" ? "Farmed Engineering" : "فارمد الهندسية";
  const fullTitle = `${localized} — ${brand}`;
  const description = lang === "en" ? `${localized}: manage Farmed Engineering's platform.` : `${title}: إدارة منصة فارمد الهندسية.`;
  return { meta: [ { title: fullTitle }, { name: "description", content: description }, { property: "og:title", content: fullTitle }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" } ] };
}
