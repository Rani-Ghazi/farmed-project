import { adminHead } from "@/lib/i18n/head";
import { missingEn, useI18n } from "@/lib/i18n";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EmptyState, ErrorState, StatusBadge } from "@/components/site/common";
import { MediaImage } from "@/components/site/media";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney, formatNumber, projectTypeLabel, requestStatusLabel } from "@/lib/constants";
export const Route = createFileRoute("/_authenticated/admin/projects/")({ head: ({ match }) => adminHead("المشاريع", match.search.adminLang ?? "ar"), component: Projects });
function Projects() {
    const { tr, lang, dir } = useI18n();
    const [q, setQ] = useState("");
    const query = useQuery({
        queryKey: ["adminProjects"],
        queryFn: async () => {
            const { data, error } = await supabase.from("projects").select("*").order("created_at", { ascending: false });
            if (error)
                throw error;
            return data;
        },
    });
    const rows = (query.data ?? []).filter((p) => !q || `${p.title} ${p.state ?? ""} ${p.locality ?? ""}`.includes(q));
    return (<div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{tr("المشاريع")}</h1>
        <Button asChild><Link to="/admin/projects/$id" params={{ id: "new" }}><Plus className="h-4 w-4"/>{tr("مشروع جديد")}</Link></Button>
      </div>
      <Input placeholder={tr("بحث...")} value={q} onChange={(e) => setQ(e.target.value)} className="mt-6 sm:max-w-xs"/>
      <div className="mt-6">
        {query.isLoading ? <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary"/></div>
            : query.isError ? <ErrorState />
                : rows.length === 0 ? <EmptyState title={tr("لا توجد مشاريع")} description={tr("أنشئ مشروعاً جديداً أو حوّل طلباً مقبولاً إلى مشروع.")}/>
                    : (<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tr(rows.map((p) => (<Link key={p.id} to="/admin/projects/$id" params={{ id: p.id }} className="overflow-hidden rounded-lg border bg-card shadow-card transition-colors hover:border-primary">
                  <MediaImage path={p.cover_image} alt={tr(p.title)} className="aspect-[16/9] w-full"/>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-primary">{tr(projectTypeLabel(p.project_type))}</span>
                      <div className="flex gap-1.5">
                        {!p.is_published && <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">{tr("غير منشور")}</span>}
                        {p.is_archived && <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">{tr("مؤرشف")}</span>}
                        <StatusBadge status={p.status} label={tr(requestStatusLabel(p.status))}/>
                      </div>
                    </div>
                    <h3 className="mt-2 font-bold leading-snug">{tr(p.title)}</h3>{missingEn(p, ["title", "description"]) && <p className="mt-1 text-xs text-warning">{tr("الترجمة الإنجليزية غير مكتملة")}</p>}
                    <p className="mt-1 text-sm text-muted-foreground">{[p.village, p.locality, p.state].filter(Boolean).join(tr("، ")) || "—"}</p>
                    <p className="mt-2 text-sm"><b>{tr(formatMoney(p.estimated_cost, p.currency, lang))}</b> · {tr(formatNumber(p.beneficiaries, lang))}{" "}{tr("مستفيد")}</p>
                  </div>
                </Link>)))}
            </div>)}
      </div>
    </div>);
}
