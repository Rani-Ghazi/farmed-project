import { localizeHead } from "@/lib/i18n/head";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { SiteLayout } from "@/components/site/SiteLayout";
import { PageHeader } from "@/components/site/common";
import { Field } from "@/components/site/SupportDialog";
import { FileInput } from "@/components/site/FileInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DOC_TYPES, IMAGE_TYPES, MAX_DOC_MB, MAX_IMAGE_MB, MAX_VIDEO_MB, VIDEO_TYPES, uploadFile } from "@/lib/media";
import { ORG_TYPES, PROJECT_TYPES, SUDAN_STATES } from "@/lib/constants";
import { ServiceQuestions } from "@/components/site/ServiceQuestions";
import { pickAnswers, SERVICE_QUESTIONS, validateAnswers, type Answers } from "@/lib/service-questions";
export const Route = createFileRoute("/request")({
    head: ({ match }) => localizeHead(({
        meta: [
            { title: "تقديم طلب مشروع — فارمد الهندسية" },
            { name: "description", content: "قدّم طلب مشروع مياه أو طاقة لمدرستك أو مجتمعك أو منظمتك وسيراجعه فريق فارمد الهندسية." },
            { property: "og:title", content: "تقديم طلب مشروع — فارمد الهندسية" },
            { property: "og:description", content: "قدّم طلبك وسيتواصل معك فريقنا بعد المراجعة." },
        ],
    }), match.search.lang ?? (match.search.adminLang ?? "ar")),
    component: RequestPage,
});
const schema = z.object({
    org_name: z.string().trim().min(2, "اسم الجهة مطلوب").max(200),
    contact_name: z.string().trim().min(2, "اسم المسؤول مطلوب").max(150),
    phone: z.string().trim().regex(/^[0-9+ ()-]{7,20}$/, "رقم هاتف غير صالح"),
    email: z.union([z.literal(""), z.string().trim().email("بريد إلكتروني غير صالح").max(200)]),
    org_type: z.string().min(1, "نوع الجهة مطلوب"),
    state: z.string().min(1, "الولاية مطلوبة"),
    locality: z.string().trim().min(1, "المحلية مطلوبة").max(100),
    village: z.string().trim().min(1, "المنطقة / القرية مطلوبة").max(150),
    geo_location: z.string().trim().max(300),
    project_type: z.string().min(1, "نوع المشروع مطلوب"),
    need_description: z.string().trim().min(10, "اشرح الاحتياج ببعض التفصيل (10 أحرف على الأقل)").max(5000),
    need_reason: z.string().trim().min(10, "اشرح سبب الحاجة ببعض التفصيل").max(5000),
    expected_beneficiaries: z.coerce.number({ invalid_type_error: "أدخل رقماً" }).int("أدخل عدداً صحيحاً").min(1, "عدد المستفيدين مطلوب").max(10000000),
    extra_notes: z.string().trim().max(5000),
});
const empty = {
    org_name: "", contact_name: "", phone: "", email: "", org_type: "", state: "", locality: "", village: "",
    geo_location: "", project_type: "", need_description: "", need_reason: "", expected_beneficiaries: "", extra_notes: "",
};
function RequestPage() {
    const { tr, lang, dir } = useI18n();
    const [form, setForm] = useState<Record<string, string>>(empty);
    const [images, setImages] = useState<File[]>([]);
    const [video, setVideo] = useState<File[]>([]);
    const [docs, setDocs] = useState<File[]>([]);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [answers, setAnswers] = useState<Answers>({});
    const [qFiles, setQFiles] = useState<Record<string, File[]>>({});
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
    async function submit(e: React.FormEvent) {
        e.preventDefault();
        const parsed = schema.safeParse(form);
        const errs: Record<string, string> = {};
        if (!parsed.success)
            parsed.error.issues.forEach((i) => (errs[String(i.path[0])] = i.message));
        Object.assign(errs, validateAnswers(form.project_type, answers));
        if (!images.length)
            errs.images = tr("يرجى إرفاق صورة واحدة على الأقل للموقع");
        if (!video.length)
            errs.video = tr("يرجى إرفاق فيديو للموقع");
        if (!parsed.success || Object.keys(errs).length) {
            setErrors(errs);
            setTimeout(() => document.querySelector("[data-error]")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
            return;
        }
        setErrors({});
        setBusy(true);
        try {
            const d = parsed.data;
            const site_images = await Promise.all(images.map((f) => uploadFile("request-attachments", "requests", f)));
            const video_path = video[0] ? await uploadFile("request-attachments", "requests", video[0]) : null;
            const documents = await Promise.all(docs.map((f) => uploadFile("request-attachments", "requests", f)));
            const service_answers = pickAnswers(d.project_type, answers);
            for (const q of SERVICE_QUESTIONS[d.project_type] ?? []) {
                if (q.type === "images" && qFiles[q.key]?.length)
                    service_answers[q.key] = await Promise.all(qFiles[q.key].map((f) => uploadFile("request-attachments", "requests", f)));
            }
            const { error } = await supabase.from("project_requests").insert({
                org_name: d.org_name, contact_name: d.contact_name, phone: d.phone, email: d.email || null,
                org_type: d.org_type, state: d.state, locality: d.locality, village: d.village,
                geo_location: d.geo_location || null, project_type: d.project_type as never,
                need_description: d.need_description, need_reason: d.need_reason,
                expected_beneficiaries: d.expected_beneficiaries, extra_notes: d.extra_notes || null,
                site_images, video_path, documents, service_answers,
            });
            if (error)
                throw error;
            setDone(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
        catch {
            setErrors({ form: "تعذّر إرسال الطلب. يرجى التحقق من اتصالك والمحاولة مرة أخرى." });
        }
        finally {
            setBusy(false);
        }
    }
    if (done)
        return (<SiteLayout>
        <div className="container mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center">
          <CheckCircle2 className="h-16 w-16 text-success"/>
          <h1 className="mt-6 text-2xl font-bold md:text-3xl">{tr("تم استلام طلبكم بنجاح")}</h1>
          <p className="mt-3 leading-8 text-muted-foreground">{tr("سيتم مراجعته من قبل فريق Farmed Engineering وسنتواصل معكم على بياناتكم المسجلة.")}</p>
          <div className="mt-8 flex gap-3">
            <Button asChild><Link to="/">{tr("العودة للرئيسية")}</Link></Button>
            <Button asChild variant="outline"><Link to="/projects">{tr("استعرض المشاريع")}</Link></Button>
          </div>
        </div>
      </SiteLayout>);
    const err = (k: string) => (errors[k] ? <span data-error/> : null);
    return (<SiteLayout>
      <PageHeader eyebrow={tr("تقديم طلب")} title={tr("طلب مشروع جديد")} description={tr("هذا النموذج مخصص للمدارس والمجتمعات والمنظمات والمراكز الصحية. الحقول المعلّمة بـ * إلزامية، وسيراجع فريقنا طلبكم ويتواصل معكم.")}/>
      <section className="container mx-auto max-w-3xl px-4 py-14">
        <form onSubmit={submit} noValidate className="space-y-8">
          <div className="space-y-4 rounded-2xl border bg-card p-6 shadow-card md:p-8">
            <h2 className="flex items-center gap-3 text-xl font-bold"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-gradient text-sm text-primary-foreground">1</span>{tr("بيانات الجهة")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={tr("اسم الجهة *")} error={tr(errors.org_name)}><Input value={form.org_name} onChange={set("org_name")}/>{tr(err("org_name"))}</Field>
              <Field label={tr("اسم المسؤول *")} error={tr(errors.contact_name)}><Input value={form.contact_name} onChange={set("contact_name")}/>{tr(err("contact_name"))}</Field>
              <Field label={tr("رقم الهاتف *")} error={tr(errors.phone)}><Input dir="ltr" inputMode="tel" value={form.phone} onChange={set("phone")}/>{tr(err("phone"))}</Field>
              <Field label={tr("البريد الإلكتروني (اختياري)")} error={tr(errors.email)}><Input dir="ltr" type="email" value={form.email} onChange={set("email")}/></Field>
              <Field label={tr("نوع الجهة *")} error={tr(errors.org_type)}>
                <Select value={form.org_type} onValueChange={(v) => setForm((f) => ({ ...f, org_type: v }))} dir={dir}>
                  <SelectTrigger><SelectValue placeholder={tr("اختر نوع الجهة")}/></SelectTrigger>
                  <SelectContent>{tr(ORG_TYPES.map((t) => <SelectItem key={t} value={t}>{tr(t)}</SelectItem>))}</SelectContent>
                </Select>
                {tr(err("org_type"))}
              </Field>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border bg-card p-6 shadow-card md:p-8">
            <h2 className="flex items-center gap-3 text-xl font-bold"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-gradient text-sm text-primary-foreground">2</span>{tr("الموقع")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={tr("الولاية *")} error={tr(errors.state)}>
                <Select value={form.state} onValueChange={(v) => setForm((f) => ({ ...f, state: v }))} dir={dir}>
                  <SelectTrigger><SelectValue placeholder={tr("اختر الولاية")}/></SelectTrigger>
                  <SelectContent>{tr(SUDAN_STATES.map((t) => <SelectItem key={t} value={t}>{tr(t)}</SelectItem>))}</SelectContent>
                </Select>
                {tr(err("state"))}
              </Field>
              <Field label={tr("المحلية *")} error={tr(errors.locality)}><Input value={form.locality} onChange={set("locality")}/>{tr(err("locality"))}</Field>
              <Field label={tr("المنطقة / القرية *")} error={tr(errors.village)}><Input value={form.village} onChange={set("village")}/>{tr(err("village"))}</Field>
              <Field label={tr("الموقع الجغرافي (اختياري)")} hint={tr("رابط خرائط جوجل أو الإحداثيات")} error={tr(errors.geo_location)}><Input dir="ltr" value={form.geo_location} onChange={set("geo_location")}/></Field>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border bg-card p-6 shadow-card md:p-8">
            <h2 className="flex items-center gap-3 text-xl font-bold"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-gradient text-sm text-primary-foreground">3</span>{tr("تفاصيل الاحتياج")}</h2>
            <Field label={tr("نوع المشروع المطلوب *")} error={tr(errors.project_type)}>
              <Select value={form.project_type} onValueChange={(v) => setForm((f) => ({ ...f, project_type: v }))} dir={dir}>
                <SelectTrigger><SelectValue placeholder={tr("اختر نوع المشروع")}/></SelectTrigger>
                <SelectContent>{tr(PROJECT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{tr(t.label)}</SelectItem>))}</SelectContent>
              </Select>
              {tr(err("project_type"))}
            </Field>
            <Field label={tr("وصف الاحتياج *")} error={tr(errors.need_description)}><Textarea rows={4} value={form.need_description} onChange={set("need_description")}/>{tr(err("need_description"))}</Field>
            <Field label={tr("سبب الحاجة للمشروع *")} error={tr(errors.need_reason)}><Textarea rows={4} value={form.need_reason} onChange={set("need_reason")}/>{tr(err("need_reason"))}</Field>
            <Field label={tr("عدد المستفيدين المتوقع *")} error={tr(errors.expected_beneficiaries)}><Input type="number" min={1} dir="ltr" value={form.expected_beneficiaries} onChange={set("expected_beneficiaries")}/>{tr(err("expected_beneficiaries"))}</Field>
          </div>

          <ServiceQuestions service={form.project_type} answers={answers} onChange={(k, v) => setAnswers((a) => ({ ...a, [k]: v }))} files={qFiles} onFiles={(k, f) => setQFiles((s) => ({ ...s, [k]: f }))} errors={errors}/>

          <div className="space-y-5 rounded-2xl border bg-card p-6 shadow-card md:p-8">
            <h2 className="flex items-center gap-3 text-xl font-bold"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-gradient text-sm text-primary-foreground">4</span>{tr("المرفقات")}</h2>
            <Field label={tr("صور الموقع *")} error={tr(errors.images)}>{tr(err("images"))}
              <FileInput accept={IMAGE_TYPES.join(",")} files={images} onChange={setImages} maxMb={MAX_IMAGE_MB} label={tr("أضف صوراً للموقع")}/>
            </Field>
            <Field label={tr("فيديو *")} error={tr(errors.video)}>{tr(err("video"))}
              <FileInput accept={VIDEO_TYPES.join(",")} files={video} onChange={setVideo} maxMb={MAX_VIDEO_MB} multiple={false} label={tr("أضف فيديو واحداً")}/>
            </Field>
            <Field label={tr("مستندات داعمة (اختياري)")}>
              <FileInput accept={DOC_TYPES.join(",")} files={docs} onChange={setDocs} maxMb={MAX_DOC_MB} label={tr("أضف صوراً أو ملفات PDF")}/>
            </Field>
            <Field label={tr("ملاحظات إضافية")}><Textarea rows={3} value={form.extra_notes} onChange={set("extra_notes")}/></Field>
          </div>

          {errors.form && <p className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive">{tr(errors.form)}</p>}
          <Button type="submit" size="lg" className="h-14 w-full bg-brand-gradient text-lg shadow-glow" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin"/>}{tr("إرسال الطلب")}</Button>
        </form>
      </section>
    </SiteLayout>);
}
