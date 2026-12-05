import { localizeHead } from "@/lib/i18n/head";
import { useI18n } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EmptyState, StatusBadge } from "@/components/site/common";
import { MediaImage, MediaVideo, MediaLink } from "@/components/site/media";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { formatDate, formatNumber, projectTypeLabel, REQUEST_STATUSES, requestStatusLabel, slugify } from "@/lib/constants";
import type { RequestStatus } from "@/lib/constants";
import { formatAnswer, SERVICE_QUESTIONS, type Answers } from "@/lib/service-questions";
export const Route = createFileRoute("/_authenticated/admin/requests/$id")({
    head: ({ match }) => localizeHead(({ meta: [
            { title: "تفاصيل طلب المشروع — فارمد الهندسية" },
            { name: "description", content: "مراجعة تفاصيل طلب المشروع ومرفقاته وإدارة حالته في فارمد الهندسية." },
            { property: "og:title", content: "تفاصيل طلب المشروع — فارمد الهندسية" },
            { property: "og:description", content: "مراجعة بيانات طلب المشروع وإجابات الخدمة والمرفقات." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary" },
            { name: "robots", content: "noindex" },
        ] }), match.search.lang ?? (match.search.adminLang ?? "ar")),
    component: RequestDetail,
});
function RequestDetail() {
    const { tr, lang, dir } = useI18n();
    const { id } = Route.useParams();
    const navigate = useNavigate();
    const qc = useQueryClient();
    const [status, setStatus] = useState<RequestStatus>("new");
    const [notes, setNotes] = useState("");
    const [busy, setBusy] = useState(false);
    const q = useQuery({
        queryKey: ["adminRequest", id],
        queryFn: async () => {
            const { data, error } = await supabase.from("project_requests").select("*").eq("id", id).maybeSingle();
            if (error)
                throw error;
            return data;
        },
    });
    useEffect(() => {
        if (q.data) {
            setStatus(q.data.status);
            setNotes(q.data.admin_notes ?? "");
        }
    }, [q.data]);
    if (q.isLoading)
        return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary"/></div>;
    const r = q.data;
    if (!r)
        return <EmptyState title={tr("الطلب غير موجود")}><Button asChild variant="outline"><Link to="/admin/requests">{tr("كل الطلبات")}</Link></Button></EmptyState>;
    async function save(patch: Record<string, unknown>, msg: string) {
        if (!r) return;
        setBusy(true);
        const { error } = await supabase.from("project_requests").update(patch as never).eq("id", r.id);
        setBusy(false);
        if (error) {
            toast.error(tr("تعذّر الحفظ"));
            return;
        }
        toast.success(msg);
        qc.invalidateQueries({ queryKey: ["adminRequest", id] });
        qc.invalidateQueries({ queryKey: ["adminRequests"] });
        qc.invalidateQueries({ queryKey: ["adminOverview"] });
    }
    async function convert() {
        if (!r) return;
        setBusy(true);
        const { data, error } = await supabase.from("projects").insert({
            slug: slugify(r.org_name),
            title: `${projectTypeLabel(r.project_type)} — ${r.village}, ${r.locality}`,
            project_type: r.project_type,
            request_id: r.id,
            state: r.state, locality: r.locality, village: r.village,
            description: r.need_description,
            need_reason: r.need_reason,
            beneficiaries: r.expected_beneficiaries,
            status: "published",
            is_published: false,
        }).select("id").single();
        setBusy(false);
        if (error) {
            toast.error(tr("تعذّر إنشاء المشروع"));
            return;
        }
        await supabase.from("project_requests").update({ status: "published" }).eq("id", r.id);
        toast.success(tr("تم إنشاء المشروع. أكمل بياناته ثم انشره."));
        navigate({ to: "/admin/projects/$id", params: { id: data.id } });
    }
    async function remove() {
        if (!r) return;
        const { error } = await supabase.from("project_requests").delete().eq("id", r.id);
        if (error) {
            toast.error(tr("تعذّر الحذف"));
            return;
        }
        toast.success(tr("تم حذف الطلب"));
        navigate({ to: "/admin/requests" });
    }
    return (<div className="mx-auto w-full min-w-0 max-w-5xl">
      <Button asChild variant="ghost" size="sm"><Link to="/admin/requests"><ArrowRight className="h-4 w-4 ltr:rotate-180"/>{tr("كل الطلبات")}</Link></Button>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 sm:flex sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-xl font-bold sm:text-2xl">{tr(r.org_name)}</h1>
          <div className="mt-2 grid min-w-0 gap-1 text-sm text-muted-foreground">
            <p className="break-words">{tr(r.contact_name)}</p>
            <p className="break-words"><bdi dir="ltr">{tr(r.phone)}</bdi></p>
            {r.email && <p className="break-words"><bdi dir="ltr">{tr(r.email)}</bdi></p>}
            <p>{tr(formatDate(r.created_at, lang))}</p>
          </div>
        </div>
        <div className="shrink-0"><StatusBadge status={r.status} label={tr(requestStatusLabel(r.status))}/></div>
      </div>

      <div className="mt-6 grid min-w-0 gap-4 sm:mt-8 sm:gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4 sm:space-y-6">
          <section className="min-w-0 rounded-lg border bg-card p-4 shadow-card sm:p-6">
            <h2 className="font-bold">{tr("تفاصيل الطلب")}</h2>
            <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <Item k={tr("نوع الجهة")} v={r.org_type}/>
              <Item k={tr("نوع المشروع")} v={projectTypeLabel(r.project_type)}/>
              <Item k={tr("الموقع")} v={`${r.state} — ${r.locality} — ${r.village}`}/>
              <Item k={tr("الموقع الجغرافي")} v={r.geo_location ?? "—"}/>
              <Item k={tr("المستفيدون المتوقعون")} v={formatNumber(r.expected_beneficiaries, lang)}/>
            </dl>
            <h3 className="mt-6 font-semibold">{tr("وصف الاحتياج")}</h3>
            <p className="mt-2 whitespace-pre-line break-words text-sm leading-7 text-muted-foreground">{tr(r.need_description)}</p>
            <h3 className="mt-6 font-semibold">{tr("سبب الحاجة")}</h3>
            <p className="mt-2 whitespace-pre-line break-words text-sm leading-7 text-muted-foreground">{tr(r.need_reason)}</p>
            {r.extra_notes && <><h3 className="mt-6 font-semibold">{tr("ملاحظات إضافية")}</h3><p className="mt-2 whitespace-pre-line break-words text-sm leading-7 text-muted-foreground">{tr(r.extra_notes)}</p></>}
          </section>

          {(SERVICE_QUESTIONS[r.project_type]?.length ?? 0) > 0 && (<section className="min-w-0 rounded-lg border bg-card p-4 shadow-card sm:p-6">
              <h2 className="font-bold">{tr("إجابات خاصة بخدمة:")}{tr(projectTypeLabel(r.project_type))}</h2>
              <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                {tr(SERVICE_QUESTIONS[r.project_type].filter((q) => q.type !== "images").map((q) => (<Item key={q.key} k={tr(q.label)} v={formatAnswer(q, (r.service_answers as Answers | null)?.[q.key] ?? null)}/>)))}
              </dl>
              {tr(SERVICE_QUESTIONS[r.project_type].filter((q) => q.type === "images").map((q) => {
                const imgs = (r.service_answers as Answers | null)?.[q.key];
                return Array.isArray(imgs) && imgs.length ? (<div key={q.key} className="mt-5">
                    <h3 className="text-sm font-semibold">{tr(q.label)}</h3>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {tr(imgs.map((p) => <MediaImage key={p} path={p} bucket="request-attachments" alt={tr(q.label)} className="aspect-[4/3] w-full min-w-0 max-w-full rounded-md"/>))}
                    </div>
                  </div>) : null;
            }))}
            </section>)}


          {(r.site_images.length > 0 || r.video_path || r.documents.length > 0) && (<section className="min-w-0 rounded-lg border bg-card p-4 shadow-card sm:p-6">
              <h2 className="font-bold">{tr("المرفقات")}</h2>
              {r.site_images.length > 0 && (<div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {tr(r.site_images.map((p) => <MediaImage key={p} path={p} bucket="request-attachments" alt={tr("صورة الموقع")} className="aspect-[4/3] w-full min-w-0 max-w-full rounded-md"/>))}
                </div>)}
              {r.video_path && <div className="mt-4 min-w-0"><MediaVideo path={r.video_path} bucket="request-attachments" className="aspect-video w-full min-w-0 max-w-full rounded-md"/></div>}
              {r.documents.length > 0 && (<ul className="mt-4 space-y-2 text-sm">
                  {tr(r.documents.map((p, i) => <li key={p}><MediaLink path={p} label={tr(`مستند ${i + 1}`)}/></li>))}
                </ul>)}
            </section>)}
        </div>

        <aside className="min-w-0 space-y-4 lg:self-start">
          <section className="min-w-0 rounded-lg border bg-card p-4 shadow-card sm:p-5">
            <h2 className="font-bold">{tr("إجراءات")}</h2>
            <div className="mt-4 flex gap-2">
              <Button className="flex-1" disabled={busy || r.status === "approved"} onClick={() => save({ status: "approved" }, tr("تم قبول الطلب"))}><Check className="h-4 w-4"/>{tr("قبول")}</Button>
              <Button variant="destructive" className="flex-1" disabled={busy || r.status === "rejected"} onClick={() => save({ status: "rejected" }, tr("تم رفض الطلب"))}><X className="h-4 w-4"/>{tr("رفض")}</Button>
            </div>
            <div className="mt-4 space-y-1.5">
              <Label>{tr("تغيير الحالة")}</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as RequestStatus)} dir={dir}>
                <SelectTrigger className="w-full min-w-0"><SelectValue /></SelectTrigger>
                <SelectContent>{tr(REQUEST_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{tr(s.label)}</SelectItem>))}</SelectContent>
              </Select>
              <Button variant="outline" className="w-full" disabled={busy || status === r.status} onClick={() => save({ status }, tr("تم تحديث الحالة"))}>{tr("حفظ الحالة")}</Button>
            </div>
            <Button className="mt-4 w-full" variant="accent" disabled={busy} onClick={convert}>{tr("تحويل إلى مشروع منشور")}</Button>
            <AlertDialog>
              <AlertDialogTrigger asChild><Button variant="ghost" className="mt-2 w-full text-destructive"><Trash2 className="h-4 w-4"/>{tr("حذف الطلب")}</Button></AlertDialogTrigger>
              <AlertDialogContent dir={dir}>
                <AlertDialogHeader><AlertDialogTitle>{tr("حذف الطلب نهائياً؟")}</AlertDialogTitle><AlertDialogDescription>{tr("لا يمكن التراجع عن هذا الإجراء.")}</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>{tr("إلغاء")}</AlertDialogCancel><AlertDialogAction onClick={remove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{tr("حذف")}</AlertDialogAction></AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </section>
          <section className="min-w-0 rounded-lg border bg-card p-4 shadow-card sm:p-5">
            <Label>{tr("ملاحظات داخلية")}</Label>
            <Textarea className="mt-2" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={tr("ملاحظات لا تظهر للجمهور...")}/>
            <Button variant="outline" className="mt-3 w-full" disabled={busy} onClick={() => save({ admin_notes: notes }, tr("تم حفظ الملاحظات"))}>{tr("حفظ الملاحظات")}</Button>
          </section>
        </aside>
      </div>
    </div>);
}
function Item({ k, v }: {
    k: string;
    v: string;
}) {
    const { tr, lang, dir } = useI18n();
    return <div className="min-w-0"><dt className="break-words text-muted-foreground">{tr(k)}</dt><dd className="mt-0.5 whitespace-pre-line break-words font-semibold">{tr(v)}</dd></div>;
}
