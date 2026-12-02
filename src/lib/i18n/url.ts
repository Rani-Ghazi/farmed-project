export type Lang = "ar" | "en";
export const DEFAULT_LANG: Lang = "ar";
export const isLang = (v: unknown): v is Lang => v === "ar" || v === "en";

/** Admin, sign-in and API paths are not language-prefixed. */
export const isPublicPath = (pathname: string) => !/^\/(admin|auth|api)(\/|$)/.test(pathname);

/** "/en/projects" -> { lang: "en", rest: "/projects" }; "/projects" -> { lang: null, rest: "/projects" } */
export function splitLangPath(pathname: string): { lang: Lang | null; rest: string } {
  const m = pathname.match(/^\/(ar|en)(?=\/|$)/);
  if (!m) return { lang: null, rest: pathname || "/" };
  return { lang: m[1] as Lang, rest: pathname.slice(m[0].length) || "/" };
}

/** Adds the language prefix to a public path; admin/auth/api stay unprefixed. */
export function withLang(pathname: string, lang: Lang): string {
  const { rest } = splitLangPath(pathname);
  if (!isPublicPath(rest)) return rest;
  return rest === "/" ? `/${lang}` : `/${lang}${rest}`;
}

export const LANG_COOKIE = "lang";
export function readLangCookie(cookie: string | null | undefined): Lang | null {
  const m = (cookie ?? "").match(/(?:^|;\s*)lang=(ar|en)/);
  return m ? (m[1] as Lang) : null;
}
