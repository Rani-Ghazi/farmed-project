import { adminHead } from "@/lib/i18n/head";
import { useI18n } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, Loader2, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Field } from "@/components/site/SupportDialog";
import { MediaImage } from "@/components/site/media";
import { FileInput } from "@/components/site/FileInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ContributionsPanel } from "@/components/admin/ContributionsPanel";
import { IMAGE_TYPES, MAX_IMAGE_MB, MAX_VIDEO_MB, removeFile, uploadFile, VIDEO_TYPES } from "@/lib/media";
import { PROJECT_STATUSES, PROJECT_TYPES, slugify, SUDAN_STATES } from "@/lib/constants";
import type { RequestStatus } from "@/lib/constants";
export const Route = createFileRoute("/_authenticated/admin/projects/$id")({ head: ({ match }) => adminHead("تعديل المشروع", match.search.adminLang ?? "ar"), component: ProjectEditor });
const empty = { title_en: "", short_description_en: "", description_en: "", need_reason_en: "",
    title: "", project_type: "cooler", state: "", locality: "", village: "", short_description: "", description: "",
    need_reason: "", estimated_cost: "", beneficiaries: "", status: "published" as RequestStatus, is_published: false,
    is_featured: false, project_date: "", target_amount: "", accepts_support: true,
};
function ProjectEditor() {
    const { tr, lang, dir } = useI18n();
    const { id } = Route.useParams();
    const isNew = id === "new";
    const navigate = useNavigate();
    const qc = useQueryClient();
    const [form, setForm] = useState(empty);
    const [cover, setCover] = useState<string | null>(null);
    const [images, setImages] = useState<string[]>([]);
    const [videos, setVideos] = useState<string[]>([]);
    const [newCover, setNewCover] = useState<File[]>([]);
    const [newImages, setNewImages] = useState<File[]>([]);
    const [newVideos, setNewVideos] = useState<File[]>([]);
    const [busy, setBusy] = useState(false);
    const q = useQuery({
        queryKey: ["adminProject", id],
        enabled: !isNew,
        queryFn: async () => {
            const { data, error } = await supabase.from("projects").select("*, project_media(*)").eq("id", id).maybeSingle();
            if (error)
                throw error;
            return data;
        },
    });
    useEffect(() => {
        const p = q.data;
        if (!p)
            return;
        setForm({
            title: p.title, title_en: p.title_en ?? "", short_description_en: p.short_description_en ?? "", description_en: p.description_en ?? "", need_reason_en: p.need_reason_en ?? "", project_type: p.project_type, state: p.state ?? "", locality: p.locality ?? "", village: p.village ?? "",
            short_description: p.short_description ?? "", description: p.description ?? "", need_reason: p.need_reason ?? "",
            estimated_cost: p.estimated_cost?.toString() ?? "", beneficiaries: p.beneficiaries?.toString() ?? "",
            status: p.status, is_published: p.is_published, is_featured: p.is_featured, project_date: p.project_date ?? "",
            target_amount: p.target_amount?.toString() ?? "", accepts_support: p.accepts_support,
        });
        setCover(p.cover_image);
        const media = p.project_media ?? [];
        setImages(media.filter((m) => m.kind === "image").map((m) => m.url));
        setVideos(media.filter((m) => m.kind === "video").map((m) => m.url));
    }, [q.data]);
    const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
    async function save() {
        if (form.title.trim().length < 2) {
            toast.error(tr("عنوان المشروع مطلوب"));
            return;
        }
        setBusy(true);
        try {
            let coverPath = cover;
            if (newCover[0]) {
                await removeFile("media", cover);
                coverPath = await uploadFile("media", "projects", newCover[0]);
            }
            const payload = { title_en: form.title_en.trim() || null, short_description_en: form.short_description_en.trim() || null, description_en: form.description_en.trim() || null, need_reason_en: form.need_reason_en.trim() || null,
                title: form.title.trim(), project_type: form.project_type as never, state: form.state || null,
                locality: form.locality || null, village: form.village || null, short_description: form.short_description || null,
                description: form.description || null, need_reason: form.need_reason || null,
                estimated_cost: form.estimated_cost ? Number(form.estimated_cost) : null,
                beneficiaries: form.beneficiaries ? Number(form.beneficiaries) : null,
                status: form.status, is_published: form.is_published, is_featured: form.is_featured,
                project_date: form.project_date || null, cover_image: coverPath,
                target_amount: form.target_amount ? Number(form.target_amount) : form.estimated_cost ? Number(form.estimated_cost) : null,
                accepts_support: form.accepts_support,
            };
            let projectId = id;
            if (isNew) {
                const { data, error } = await supabase.from("projects").insert({ ...payload, slug: slugify(form.title) }).select("id").single();
                if (error)
                    throw error;
                projectId = data.id;
            }
            else {
                const { error } = await supabase.from("projects").update(payload).eq("id", id);
                if (error)
                    throw error;
            }
            const upImages = await Promise.all(newImages.map((f) => uploadFile("media", "projects", f)));
            const upVideos = await Promise.all(newVideos.map((f) => uploadFile("media", "projects", f)));
            const rows = [
                ...upImages.map((url) => ({ project_id: projectId, kind: "image", url })),
                ...upVideos.map((url) => ({ project_id: projectId, kind: "video", url })),
            ];
            if (rows.length) {
                const { error } = await supabase.from("project_media").insert(rows);
                if (error)
                    throw error;
            }
            toast.success(tr("تم حفظ المشروع"));
            qc.invalidateQueries({ queryKey: ["adminProjects"] });
            qc.invalidateQueries({ queryKey: ["projects", "public"] });
            if (isNew)
                navigate({ to: "/admin/projects/$id", params: { id: projectId }, replace: true });
            else {
                setNewCover([]);
                setNewImages([]);
                setNewVideos([]);
                qc.invalidateQueries({ queryKey: ["adminProject", id] });
            }
        }
        catch {
            toast.error(tr("تعذّر حفظ المشروع"));
        }
        finally {
            setBusy(false);
        }
    }
    async function deleteMedia(kind: "image" | "video", url: string) {
        const { error } = await supabase.from("project_media").delete().eq("project_id", id).eq("url", url);
        if (!error) {
            await removeFile("media", url);
            if (kind === "image")
                setImages((l) => l.filter((u) => u !== url));
            else
                setVideos((l) => l.filter((u) => u !== url));
            toast.success(tr("تم حذف الملف"));
        }
    }
    async function remove() {
        const { error } = await supabase.from("projects").delete().eq("id", id);
        if (error) {
            toast.error(tr("تعذّر الحذف"));
            return;
        }
        // Clean up storage files (media rows are removed by the DB cascade)
        await Promise.all([removeFile("media", cover), ...images.map((u) => removeFile("media", u)), ...videos.map((u) => removeFile("media", u))]);
        toast.success(tr("تم حذف المشروع"));
        navigate({ to: "/admin/projects" });
    }
    if (!isNew && q.isLoading)
        return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary"/></div>;
    if (!isNew && !q.data)
        return <p className="text-muted-foreground">{tr("المشروع غير موجود.")}</p>;
    return (<div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm"><Link to="/admin/projects"><ArrowRight className="h-4 w-4 ltr:rotate-180"/>{tr("كل المشاريع")}</Link></Button>
        {!isNew && q.data?.is_published && (<Button asChild variant="outline" size="sm"><Link to="/projects/$slug" params={{ slug: q.data.slug }}><Eye className="h-4 w-4"/>{tr("عرض في الموقع")}</Link></Button>)}
      </div>
      <h1 className="mt-4 text-2xl font-bold">{isNew ? tr("مشروع جديد") : tr("تعديل المشروع")}</h1>

      <div className="mt-8 space-y-6">
        <section className="space-y-4 rounded-lg border bg-card p-6 shadow-card">
          <Field label={tr("عنوان المشروع *")}><Input dir="rtl" value={form.title} onChange={set("title")}/></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tr("نوع المشروع")}>
              <Select value={form.project_type} onValueChange={(v) => setForm((f) => ({ ...f, project_type: v }))} dir={dir}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{tr(PROJECT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{tr(t.label)}</SelectItem>))}</SelectContent>
              </Select>
            </Field>
            <Field label={tr("الحالة")}>
              <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v as RequestStatus }))} dir={dir}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{tr(PROJECT_STATUSES.map((t) => <SelectItem key={t.value} value={t.value}>{tr(t.label)}</SelectItem>))}</SelectContent>
              </Select>
            </Field>
          </div>
          <Field label={tr("وصف مختصر (يظهر في البطاقات)")}><Textarea rows={2} dir="rtl" value={form.short_description} onChange={set("short_description")}/></Field>
          <Field label={tr("الوصف الكامل")}><Textarea rows={5} dir="rtl" value={form.description} onChange={set("description")}/></Field>
          <Field label={tr("لماذا يحتاج المجتمع هذا المشروع؟")}><Textarea rows={3} dir="rtl" value={form.need_reason} onChange={set("need_reason")}/></Field>
        </section><section className="space-y-4 border-t pt-6"><h2 className="font-bold">{tr("المحتوى الإنجليزي")}</h2><Field label={tr("العنوان بالإنجليزية")}><Input dir="ltr" value={form.title_en} onChange={set("title_en")} /></Field>
<Field label={tr("الوصف المختصر بالإنجليزية")}><Textarea dir="ltr" value={form.short_description_en} onChange={set("short_description_en")} /></Field>
<Field label={tr("الوصف بالإنجليزية")}><Textarea dir="ltr" value={form.description_en} onChange={set("description_en")} /></Field>
<Field label={tr("سبب الحاجة بالإنجليزية")}><Textarea dir="ltr" value={form.need_reason_en} onChange={set("need_reason_en")} /></Field></section>

        <section className="space-y-4 rounded-lg border bg-card p-6 shadow-card">
          <h2 className="font-bold">{tr("الموقع والأرقام")}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={tr("الولاية")}>
              <Select value={form.state} onValueChange={(v) => setForm((f) => ({ ...f, state: v }))} dir={dir}>
                <SelectTrigger><SelectValue placeholder={tr("اختر")}/></SelectTrigger>
                <SelectContent>{tr(SUDAN_STATES.map((t) => <SelectItem key={t} value={t}>{tr(t)}</SelectItem>))}</SelectContent>
              </Select>
            </Field>
            <Field label={tr("المحلية")}><Input value={form.locality} onChange={set("locality")}/></Field>
            <Field label={tr("المنطقة / القرية")}><Input value={form.village} onChange={set("village")}/></Field>
            <Field label={tr("المبلغ المستهدف للتمويل (جنيه)")}><Input type="number" min={0} dir="ltr" value={form.target_amount} onChange={set("target_amount")} placeholder={tr("افتراضياً = التكلفة")}/></Field>
            <Field label={tr("التكلفة التقديرية (جنيه)")}><Input type="number" min={0} dir="ltr" value={form.estimated_cost} onChange={set("estimated_cost")}/></Field>
            <Field label={tr("عدد المستفيدين")}><Input type="number" min={0} dir="ltr" value={form.beneficiaries} onChange={set("beneficiaries")}/></Field>
            <Field label={tr("تاريخ المشروع")}><Input type="date" dir="ltr" value={form.project_date} onChange={set("project_date")}/></Field>
          </div>
        </section>

        <section className="space-y-5 rounded-lg border bg-card p-6 shadow-card">
          <h2 className="font-bold">{tr("الصور والفيديو")}</h2>
          <div>
            <p className="mb-2 text-sm font-semibold">{tr("الصورة الرئيسية")}</p>
            {cover && !newCover.length && (<div className="relative mb-2 w-48">
                <MediaImage path={cover} alt={tr("الصورة الرئيسية")} className="aspect-[4/3] w-full rounded-md"/>
                <Button type="button" variant="destructive" size="icon" className="absolute -top-2 -left-2 h-6 w-6" aria-label={tr("حذف الصورة")} onClick={async () => { await removeFile("media", cover); setCover(null); }}>
                  <Trash2 className="h-3 w-3"/>
                </Button>
              </div>)}
            <FileInput accept={IMAGE_TYPES.join(",")} files={newCover} onChange={setNewCover} maxMb={MAX_IMAGE_MB} multiple={false} label={tr(cover ? tr("استبدال الصورة الرئيسية") : tr("اختر الصورة الرئيسية"))}/>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">{tr("صور إضافية")}</p>
            {images.length > 0 && (<div className="mb-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {tr(images.map((u) => (<div key={u} className="relative">
                    <MediaImage path={u} alt={tr("")} className="aspect-[4/3] w-full rounded-md"/>
                    <Button type="button" variant="destructive" size="icon" className="absolute -top-2 -left-2 h-6 w-6" aria-label={tr("حذف")} onClick={() => deleteMedia("image", u)}><Trash2 className="h-3 w-3"/></Button>
                  </div>)))}
              </div>)}
            <FileInput accept={IMAGE_TYPES.join(",")} files={newImages} onChange={setNewImages} maxMb={MAX_IMAGE_MB} label={tr("أضف صوراً")}/>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">{tr("فيديوهات")}</p>
            {videos.length > 0 && (<ul className="mb-2 space-y-1 text-sm">
                {tr(videos.map((u) => (<li key={u} className="flex items-center justify-between rounded border p-2">
                    <span className="truncate" dir="ltr">{tr(u.split("/").pop())}</span>
                    <Button type="button" variant="ghost" size="icon" aria-label={tr("حذف")} onClick={() => deleteMedia("video", u)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                  </li>)))}
              </ul>)}
            <FileInput accept={VIDEO_TYPES.join(",")} files={newVideos} onChange={setNewVideos} maxMb={MAX_VIDEO_MB} label={tr("أضف فيديوهات")}/>
          </div>
        </section>

        <section className="flex flex-wrap items-center gap-6 rounded-lg border bg-card p-6 shadow-card">
          <label className="flex items-center gap-3">
            <Switch checked={form.is_published} onCheckedChange={(v) => setForm((f) => ({ ...f, is_published: v }))}/>
            <span className="flex items-center gap-1.5 text-sm font-semibold">{form.is_published ? <Eye className="h-4 w-4 text-success"/> : <EyeOff className="h-4 w-4 text-muted-foreground"/>}{tr("منشور للجمهور")}</span>
          </label>
          <label className="flex items-center gap-3">
            <Switch checked={form.is_featured} onCheckedChange={(v) => setForm((f) => ({ ...f, is_featured: v }))}/>
            <span className="flex items-center gap-1.5 text-sm font-semibold"><Star className="h-4 w-4 text-accent"/>{tr("مميز في الرئيسية")}</span>
          </label>
          <label className="flex items-center gap-3">
            <Switch checked={form.accepts_support} onCheckedChange={(v) => setForm((f) => ({ ...f, accepts_support: v }))}/>
            <span className="text-sm font-semibold">{tr("يستقبل الدعم")}</span>
          </label>
        </section>

        {!isNew && <ContributionsPanel projectId={id}/>}

        <div className="flex flex-wrap gap-3">
          <Button size="lg" onClick={save} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin"/>}{tr("حفظ المشروع")}</Button>
          {!isNew && (<AlertDialog>
              <AlertDialogTrigger asChild><Button variant="destructive" size="lg"><Trash2 className="h-4 w-4"/>{tr("حذف")}</Button></AlertDialogTrigger>
              <AlertDialogContent dir={dir}>
                <AlertDialogHeader><AlertDialogTitle>{tr("حذف المشروع نهائياً؟")}</AlertDialogTitle><AlertDialogDescription>{tr("سيُحذف المشروع وكل وسائطه. يمكنك بدلاً من ذلك إلغاء نشره.")}</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>{tr("إلغاء")}</AlertDialogCancel><AlertDialogAction onClick={remove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{tr("حذف")}</AlertDialogAction></AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>)}
        </div>
      </div>
    </div>);
}
