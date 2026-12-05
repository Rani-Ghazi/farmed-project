import { localizeHead } from "@/lib/i18n/head";
import { pick, useI18n } from "@/lib/i18n";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Building2, Calendar, MapPin, Users, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState, ErrorState, LoadingState, StatusBadge } from "@/components/site/common";
import { MediaImage, MediaVideo } from "@/components/site/media";
import { SupportDialog } from "@/components/site/SupportDialog";
import { FundingProgress } from "@/components/site/FundingProgress";
import { acceptsSupport, computeFunding } from "@/lib/funding";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney, formatNumber, projectTypeLabel, requestStatusLabel } from "@/lib/constants";
export const Route = createFileRoute("/projects/$slug")({
    head: ({ match }) => localizeHead(({
        meta: [
            { title: "تفاصيل المشروع — فارمد الهندسية" },
            { name: "description", content: "تفاصيل المشروع وتكلفته وعدد المستفيدين وكيفية دعمه مع فارمد الهندسية." },
            { property: "og:title", content: "تفاصيل المشروع — فارمد الهندسية" },
            { property: "og:description", content: "ادعم هذا المشروع مع فارمد الهندسية." },
        ],
    }), match.search.lang ?? (match.search.adminLang ?? "ar")),
    component: ProjectDetail,
});
function ProjectDetail() {
    const { tr, lang, dir } = useI18n();
    const { slug } = Route.useParams();
    const q = useQuery({
        queryKey: ["project", slug],
        queryFn: async () => {
            const { data, error } = await supabase.from("projects").select("*, project_media(*)").eq("slug", slug).maybeSingle();
            if (error)
                throw error;
            return data;
        },
    });
    const [active, setActive] = useState<string | null>(null);
    if (q.isLoading)
        return <SiteLayout><LoadingState /></SiteLayout>;
    if (q.isError)
        return <SiteLayout><div className="container mx-auto max-w-6xl p-8"><ErrorState /></div></SiteLayout>;
    const p = q.data;
    if (!p)
        return (<SiteLayout>
        <div className="container mx-auto max-w-6xl p-8">
          <EmptyState title={tr("المشروع غير موجود أو غير منشور")}><Button asChild><Link to="/projects">{tr("كل المشاريع")}</Link></Button></EmptyState>
        </div>
      </SiteLayout>);
    const media = [...(p.project_media ?? [])].sort((a, b) => a.sort_order - b.sort_order);
    const images = [p.cover_image, ...media.filter((m) => m.kind === "image").map((m) => m.url)].filter(Boolean) as string[];
    const videos = media.filter((m) => m.kind === "video");
    const loc = [p.village, p.locality, p.state].filter(Boolean).join(tr("، "));
    const main = active ?? images[0] ?? null;
    return (<SiteLayout>
      <section className="container mx-auto max-w-6xl px-4 py-8 md:py-12">
        <nav className="mb-4 break-words text-sm text-muted-foreground"><Link to="/projects" className="hover:text-primary">{tr("المشاريع")}</Link> / {tr((pick(p, "title", lang) ?? ""))}</nav>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded bg-primary-soft px-2 py-1 text-xs font-semibold text-primary">{tr(projectTypeLabel(p.project_type))}</span>
          <StatusBadge status={p.status} label={tr(requestStatusLabel(p.status))}/>
        </div>
        <h1 className="mt-3 break-words text-2xl font-bold sm:text-3xl md:text-4xl">{tr((pick(p, "title", lang) ?? ""))}</h1>
        {loc && <p className="mt-2 flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4"/> {tr(loc)}</p>}

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <MediaImage path={main} alt={tr((pick(p, "title", lang) ?? ""))} className="aspect-video w-full rounded-lg"/>
            {images.length > 1 && (<div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {tr(images.map((img) => (<button key={img} onClick={() => setActive(img)} className={`shrink-0 overflow-hidden rounded-md border-2 ${main === img ? "border-primary" : "border-transparent"}`}>
                    <MediaImage path={img} alt={tr("")} className="h-16 w-24"/>
                  </button>)))}
              </div>)}
            <div className="mt-10 space-y-8">
              <div>
                <h2 className="text-xl font-bold">{tr("وصف المشروع")}</h2>
                <p className="mt-3 whitespace-pre-line break-words leading-8 text-muted-foreground">{(pick(p, "description", lang) ?? "") || (pick(p, "short_description", lang) ?? "") || "—"}</p>
              </div>
              {(pick(p, "need_reason", lang) ?? "") && (<div className="rounded-lg border-s-4 border-accent bg-sand/50 p-5">
                  <h2 className="text-xl font-bold">{tr("لماذا يحتاج المجتمع هذا المشروع؟")}</h2>
                  <p className="mt-3 whitespace-pre-line break-words leading-8">{tr((pick(p, "need_reason", lang) ?? ""))}</p>
                </div>)}
              {videos.length > 0 && (<div>
                  <h2 className="text-xl font-bold">{tr("فيديوهات")}</h2>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">{tr(videos.map((v) => <MediaVideo key={v.id} path={v.url} className="aspect-video w-full rounded-lg"/>))}</div>
                </div>)}
            </div>
          </div>
          <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
            <div className="rounded-lg border bg-card p-6 shadow-card">
              <p className="text-sm text-muted-foreground">{tr("التكلفة التقديرية")}</p>
              <p className="mt-1 font-display text-3xl font-bold text-primary">{tr(formatMoney(p.estimated_cost, p.currency, lang))}</p>
              {p.target_amount ? <div className="mt-5"><FundingProgress target={p.target_amount} received={p.received_amount}/></div> : null}
              <dl className="mt-6 space-y-3 border-t pt-5 text-sm">
                <Row icon={Users} k={tr("عدد المستفيدين")} v={formatNumber(p.beneficiaries, lang)}/>
                <Row icon={MapPin} k={tr("الموقع")} v={loc || "—"}/>
                <Row icon={Calendar} k={tr("التاريخ")} v={formatDate(p.project_date ?? p.created_at, lang)}/>
                <Row icon={Wallet} k={tr("الحالة")} v={requestStatusLabel(p.status)}/>
              </dl>
              <div className="mt-6">
                {p.status === "completed" ? (<p className="rounded-md bg-success/10 p-3 text-center text-sm font-semibold text-success">{tr("تم تنفيذ هذا المشروع بنجاح")}</p>) : !acceptsSupport(p) || computeFunding(p.target_amount, p.received_amount).complete ? (<p className="rounded-md bg-secondary p-3 text-center text-sm font-semibold">{computeFunding(p.target_amount, p.received_amount).complete ? tr("اكتمل تمويل هذا المشروع — شكراً للداعمين") : tr("هذا المشروع لا يستقبل الدعم حالياً")}</p>) : (<SupportDialog projectId={p.id} projectTitle={(pick(p, "title", lang) ?? "")}/>)}
              </div>
            </div>
            <div className="mt-4 flex gap-3 rounded-lg border bg-secondary p-5 text-sm">
              <Building2 className="h-5 w-5 shrink-0 text-primary"/>
              <p className="leading-6 text-muted-foreground">{tr("يُدار هذا المشروع ويُنفّذ بواسطة")}{" "}<b className="text-foreground">{tr("فارمد الهندسية")}</b>{tr("، مع توثيق كامل للمراحل.")}<Link to="/contact" className="text-primary underline">{tr("تواصل معنا")}</Link>
              </p>
            </div>
          </aside>
        </div>
      </section>
    </SiteLayout>);
}
function Row({ icon: Icon, k, v }: {
    icon: typeof Users;
    k: string;
    v: string;
}) {
    const { tr, lang, dir } = useI18n();
    return (<div className="flex items-start justify-between gap-3">
      <dt className="flex items-center gap-2 text-muted-foreground"><Icon className="h-4 w-4"/>{tr(k)}</dt>
      <dd className="text-end font-semibold">{tr(v)}</dd>
    </div>);
}
