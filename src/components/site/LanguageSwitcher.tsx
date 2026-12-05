import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { isPublicPath, type Lang } from "@/lib/i18n/url";

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { lang, tr } = useI18n();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const admin = !isPublicPath(pathname);
  function change(next: Lang) {
    document.cookie = `${admin ? "adminLang" : "lang"}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...(admin ? { adminLang: next } : { lang: next }) }), resetScroll: false });
  }
  return (
    <div className={`inline-flex shrink-0 items-center gap-0.5 ${className}`} role="group" aria-label={tr("تغيير اللغة")} dir="ltr">
      <Button variant="ghost" size="sm" className="h-8 px-1.5 text-xs aria-pressed:font-bold aria-pressed:underline aria-pressed:underline-offset-4" lang="ar" aria-pressed={lang === "ar"} onClick={() => change("ar")}>العربية</Button>
      <span className="text-muted-foreground" aria-hidden>|</span>
      <Button variant="ghost" size="sm" className="h-8 px-1.5 text-xs aria-pressed:font-bold aria-pressed:underline aria-pressed:underline-offset-4" lang="en" aria-pressed={lang === "en"} onClick={() => change("en")}>English</Button>
    </div>
  );
}
