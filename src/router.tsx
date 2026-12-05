import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { routeTree } from "./routeTree.gen";
import { DEFAULT_LANG, isLang, isPublicPath, readLangCookie, splitLangPath, withLang, type Lang } from "./lib/i18n/url";

// Saved language preference (cookie) for visits to unprefixed URLs.
const readSavedLang = createIsomorphicFn()
  .server(() => readLangCookie(getRequestHeader("cookie")))
  .client(() => readLangCookie(document.cookie));

export const getRouter = () => {
  const queryClient = new QueryClient();
  // One router per request on the server, so this holds that request's language.
  let current: Lang = DEFAULT_LANG;

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // Public URLs carry the language as a prefix (/ar/..., /en/...); internally it is the `lang` search param.
    rewrite: {
      input: ({ url }) => {
        const { lang, rest } = splitLangPath(url.pathname);
        if (!isPublicPath(rest)) { url.pathname = rest; return url; }
        current = lang ?? readSavedLang() ?? DEFAULT_LANG;
        url.pathname = rest;
        url.searchParams.set("lang", current);
        return url;
      },
      output: ({ url }) => {
        const l = url.searchParams.get("lang");
        url.searchParams.delete("lang");
        if (!isPublicPath(url.pathname)) return url;
        url.searchParams.delete("adminLang");
        url.pathname = withLang(url.pathname, isLang(l) ? l : current);
        return url;
      },
    },
  });

  return router;
};
