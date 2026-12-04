import { localizeHead } from "@/lib/i18n/head";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Lock, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export const Route = createFileRoute("/auth")({
    head: ({ match }) => localizeHead(({
        meta: [
            { title: "دخول الإدارة — فارمد الهندسية" },
            { name: "robots", content: "noindex" },
            { name: "description", content: "تسجيل دخول إدارة فارمد الهندسية." },
            { property: "og:title", content: "دخول الإدارة — فارمد الهندسية" },
            { property: "og:description", content: "تسجيل دخول إدارة فارمد الهندسية." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary" },
        ],
    }), match.search.lang ?? (match.search.adminLang ?? "ar")),
    component: Auth,
});
function Auth() {
    const { tr, lang, dir } = useI18n();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        setBusy(false);
        if (error) {
            setError(tr("بيانات الدخول غير صحيحة. تأكد من البريد وكلمة المرور."));
            return;
        }
        navigate({ to: "/admin" });
    }
    return (<SiteLayout>
      <div className="container mx-auto flex max-w-md flex-col items-center px-4 py-20">
        <div className="w-full rounded-lg border bg-card p-8 shadow-card">
          <h1 className="text-center text-2xl font-bold">{tr("دخول الإدارة")}</h1>
          <p className="mt-2 text-center text-sm text-muted-foreground">{tr("هذه الصفحة مخصصة لفريق فارمد الهندسية.")}</p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">{tr("البريد الإلكتروني")}</Label>
              <div className="relative">
                <Mail className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground"/>
                <Input id="email" type="email" dir="ltr" required value={email} onChange={(e) => setEmail(e.target.value)} className="ps-9"/>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">{tr("كلمة المرور")}</Label>
              <div className="relative">
                <Lock className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground"/>
                <Input id="password" type="password" dir="ltr" required value={password} onChange={(e) => setPassword(e.target.value)} className="ps-9"/>
              </div>
            </div>
            {error && <p className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive">{tr(error)}</p>}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin"/>}{tr("دخول")}</Button>
          </form>
        </div>
        <Button asChild variant="link" className="mt-4"><Link to="/">{tr("العودة للموقع")}</Link></Button>
      </div>
    </SiteLayout>);
}
