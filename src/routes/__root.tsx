import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  retainSearchParams,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";

import { LangContext, dirOf, useI18n } from "@/lib/i18n";
import { isLang, isPublicPath } from "@/lib/i18n/url";
import { localizeHead } from "@/lib/i18n/head";
import { Button } from "@/components/ui/button";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  const { tr } = useI18n();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{tr("الصفحة غير موجودة")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {tr("الصفحة التي تبحث عنها غير موجودة أو تم نقلها.")}
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {tr("العودة للرئيسية")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const { tr } = useI18n();
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {tr("تعذّر تحميل الصفحة")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          حدث خطأ ما. حاول التحديث أو {tr("العودة للرئيسية")}.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {tr("حاول مجدداً")}
          </Button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {tr("العودة للرئيسية")}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  validateSearch: (search: Record<string, unknown>): { lang?: "ar" | "en"; adminLang?: "ar" | "en" } => ({
    ...(isLang(search["lang"]) ? { lang: search["lang"] } : {}),
    ...(isLang(search["adminLang"]) ? { adminLang: search["adminLang"] } : {}),
  }),
  search: { middlewares: [retainSearchParams(["lang", "adminLang"])] },
  head: ({ match }) => localizeHead({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "فارمد الهندسية | Farmed Engineering" },
      { name: "description", content: "منصة فارمد الهندسية لمشاريع المياه والطاقة في السودان." },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "ar_SD" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" as const },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Readex+Pro:wght@500;600;700&display=swap" },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
    ],
  }, (isPublicPath(match.pathname) ? match.search.lang : match.search.adminLang) ?? "ar"),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const location = useRouterState({ select: (s) => s.location });
  const router = useRouter();
  const admin = !isPublicPath(location.pathname);
  const search = Route.useSearch();
  const lang = (admin ? search.adminLang : search.lang) ?? "ar";
  useEffect(() => {
    if (admin && !search.adminLang) {
      const saved = document.cookie.match(/(?:^|;\s*)adminLang=(ar|en)/)?.[1];
      if (isLang(saved)) void router.navigate({ to: ".", search: (prev) => ({ ...prev, adminLang: saved }), replace: true, resetScroll: false });
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = dirOf(lang);
  }, [admin, search.adminLang, lang, router]);
  return (
    <LangContext.Provider value={lang}>
    <html lang={lang} dir={dirOf(lang)}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
    </LangContext.Provider>
  );
}

function RootComponent() {
  const { dir } = useI18n();
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    // Anonymous unique-visitor tracking: a random browser id, recorded at most once per day.
    if (!isPublicPath(pathname)) return;
    try {
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Khartoum" }).format(new Date());
      if (localStorage.getItem("visitorDay") === today) return;
      let id = localStorage.getItem("visitorId");
      if (!id) { id = crypto.randomUUID(); localStorage.setItem("visitorId", id); }
      void supabase.rpc("record_visit", { p_visitor_id: id }).then(({ error }) => {
        if (!error) localStorage.setItem("visitorDay", today);
      });
    } catch { /* storage unavailable */ }
  }, [pathname]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <Toaster position="top-center" dir={dir} richColors />
    </QueryClientProvider>
  );
}
