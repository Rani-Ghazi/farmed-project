import { pageText } from "@/lib/i18n/page-content";
import { localizeHead } from "@/lib/i18n/head";
import { pick, useI18n } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Hammer, HeartHandshake, SearchCheck, Camera } from "lucide-react";
import { serviceIcon } from "@/lib/icons";
import heroImg from "@/assets/hero.webp";
import aboutImg from "@/assets/about.webp";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, LoadingState, SectionHeading } from "@/components/site/common";
import { ProjectCard } from "@/components/site/ProjectCard";
import { MediaImage } from "@/components/site/media";
import { ContactBlock } from "@/components/site/ContactBlock";
import { portfolioQuery, publicProjectsQuery, servicesQuery, settingsQuery } from "@/lib/queries";
import { formatDate, projectTypeLabel } from "@/lib/constants";
export const Route = createFileRoute("/")({
    head: ({ match }) => localizeHead(({
        meta: [
            { title: "فارمد الهندسية — مشاريع المياه والطاقة في السودان" },
            { name: "description", content: "فارمد الهندسية تنفّذ مشاريع المبردات الحرارية وحفر الآبار والطاقة الشمسية، وتربط المجتمعات المحتاجة بالداعمين." },
            { property: "og:title", content: "فارمد الهندسية — مشاريع المياه والطاقة في السودان" },
            { property: "og:description", content: "اطلب مشروعاً لمجتمعك أو ادعم مشروعاً قائماً مع فارمد الهندسية." },
        ],
        links: [
            { rel: "preload", as: "image", href: heroImg, fetchpriority: "high" },
        ],
    }), match.search.lang ?? (match.search.adminLang ?? "ar")),
    component: Home,
});
const STEPS = [
    { icon: ClipboardList, t: "تقديم الطلب", d: "تقدّم الجهة المستفيدة طلب مشروع مع تفاصيل الاحتياج والموقع." },
    { icon: SearchCheck, t: "المراجعة والاعتماد", d: "يدرس فريق فارمد الطلب فنياً وميدانياً ويعتمده ويحدد تكلفته." },
    { icon: HeartHandshake, t: "نشر المشروع ودعمه", d: "يُنشر المشروع على المنصة ليطّلع عليه الداعمون ويبدوا رغبتهم في دعمه." },
    { icon: Hammer, t: "التنفيذ والتوثيق", d: "ينفّذ فريقنا المشروع ويوثّقه بالصور قبل وبعد في معرض الأعمال." },
];
function Home() {
    const { tr, lang, dir } = useI18n();
    const services = useQuery(servicesQuery);
    const siteSettings = useQuery(settingsQuery);
    const projects = useQuery(publicProjectsQuery);
    const portfolio = useQuery(portfolioQuery);
    const featured = (projects.data ?? []).filter((p) => p.status !== "completed").sort((a, b) => Number(b.is_featured) - Number(a.is_featured)).slice(0, 3);
    return (<SiteLayout>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-ink">
        <img src={heroImg} alt={tr("نظام طاقة شمسية يشغّل بئر مياه في قرية سودانية")} width={1600} height={906} fetchPriority="high" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover"/>
        <div className="absolute inset-0 -z-10 bg-hero-overlay"/>
        <div className="container mx-auto max-w-6xl px-4 py-28 md:py-44">
          <div className="max-w-2xl text-ink-foreground animate-fade-up">
            <span className="eyebrow">{tr("هندسة في خدمة المجتمع")}</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight md:text-7xl">{tr("مياه نظيفة وطاقة مستدامة")}<br />
              <span className="text-accent">{tr("لكل مجتمع في السودان")}</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-ink-foreground/80">{pageText(siteSettings.data?.content_translations, "homeLead", lang, tr("فارمد الهندسية تصمّم وتنفّذ مشاريع المبردات الحرارية وحفر الآبار وأنظمة الطاقة الشمسية، وتربط الجهات المحتاجة بالداعمين عبر منصة واضحة وشفافة."))}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="accent" className="h-13 px-8 text-base shadow-glow"><Link to="/request">{tr("اطلب مشروعاً")}</Link></Button>
              <Button asChild size="lg" variant="heroOutline" className="h-13 px-8 text-base"><Link to="/projects">{tr("استعرض المشاريع")}</Link></Button>
            </div>
          </div>
          <dl className="mt-16 grid max-w-3xl grid-cols-2 gap-3 md:grid-cols-4 animate-fade-up [animation-delay:200ms]">
            {tr([["7", tr("خدمات هندسية")], ["18", tr("ولاية نخدمها")], ["100%", tr("توثيق بالصور")], ["24/7", tr("متابعة الطلبات")]].map(([v, l]) => (<div key={l} className="rounded-2xl border border-ink-foreground/15 bg-ink/40 p-4 backdrop-blur">
                <dt className="font-display text-2xl font-bold text-accent md:text-3xl">{tr(v)}</dt>
                <dd className="mt-1 text-xs text-ink-foreground/75 md:text-sm">{tr(l)}</dd>
              </div>)))}
          </dl>
        </div>
      </section>

      {/* About short */}
      <section className="container mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 md:grid-cols-2">
        <img src={aboutImg} alt={tr("مهندسون في موقع حفر بئر")} width={1280} height={960} loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-glow"/>
        <div>
          <SectionHeading eyebrow={tr("من نحن")} title={tr("شريك هندسي موثوق لمشاريع التنمية")} description={tr("نعمل مع المدارس والمراكز الصحية والمجتمعات والمنظمات لتحويل الاحتياج إلى مشروع منفّذ بمعايير هندسية، ونوثّق كل مرحلة ليطمئن الداعم إلى أثر مساهمته.")}/>
          <Button asChild variant="outline" className="mt-6"><Link to="/about">{tr("اعرف المزيد عنا")}</Link></Button>
        </div>
      </section>

      {/* Services */}
      <section className="border-y bg-secondary blueprint">
        <div className="container mx-auto max-w-6xl px-4 py-20">
          <SectionHeading eyebrow={tr("خدماتنا")} title={tr("ما نقدّمه")}/>
          {services.isLoading ? <LoadingState /> : services.isError ? <div className="mt-8"><ErrorState /></div> : (<div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {tr(services.data?.map((s) => {
                const Icon = serviceIcon[s.project_type ?? "other"] ?? Hammer;
                return (<Link key={s.id} to="/services/$slug" params={{ slug: s.slug }} className="group rounded-2xl border bg-card p-7 shadow-card lift hover:border-primary">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient text-primary-foreground shadow-glow transition-transform group-hover:rotate-6"><Icon className="h-6 w-6"/></span>
                    <h3 className="mt-5 text-lg font-bold group-hover:text-primary">{tr((pick(s, "name", lang) ?? ""))}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{tr((pick(s, "short_description", lang) ?? ""))}</p>
                  </Link>);
            }))}
            </div>)}
        </div>
      </section>

      {/* Featured projects */}
      <section className="container mx-auto max-w-6xl px-4 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={tr("مشاريع تنتظر الدعم")} title={tr("مشاريع مميزة")}/>
          <Button asChild variant="outline"><Link to="/projects">{tr("كل المشاريع")}</Link></Button>
        </div>
        <div className="mt-10">
          {projects.isLoading ? <LoadingState /> : projects.isError ? <ErrorState /> : featured.length === 0 ? (<EmptyState title={tr("لا توجد مشاريع منشورة بعد")} description={tr("ستظهر هنا المشاريع المعتمدة فور نشرها من فريق فارمد.")}/>) : (<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{tr(featured.map((p) => <ProjectCard key={p.id} p={p}/>))}</div>)}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-ink-gradient text-ink-foreground">
        <div className="container mx-auto max-w-6xl px-4 py-20">
          <span className="eyebrow">{tr("آلية العمل")}</span>
          <h2 className="mt-3 text-3xl font-extrabold md:text-5xl">{tr("كيف تعمل المنصة")}</h2>
          <ol className="mt-12 grid gap-8 md:grid-cols-4">
            {tr(STEPS.map((s, i) => (<li key={s.t} className="relative rounded-2xl border border-ink-foreground/15 bg-ink/40 p-6 backdrop-blur transition-colors hover:border-accent">
                <span className="font-display text-5xl font-extrabold text-ink-foreground/15">0{i + 1}</span>
                <s.icon className="h-7 w-7 text-accent"/>
                <h3 className="mt-4 text-lg font-bold">{tr(s.t)}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-foreground/70">{tr(s.d)}</p>
              </li>)))}
          </ol>
        </div>
      </section>

      {/* Completed */}
      <section className="container mx-auto max-w-6xl px-4 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={tr("معرض الأعمال")} title={tr("مشاريع مكتملة")}/>
          <Button asChild variant="outline"><Link to="/portfolio">{tr("معرض الأعمال")}</Link></Button>
        </div>
        <div className="mt-10">
          {portfolio.isLoading ? <LoadingState /> : (portfolio.data ?? []).length === 0 ? (<EmptyState title={tr("لم تُضف مشاريع مكتملة بعد")} description={tr("سيتم توثيق المشاريع المنفّذة هنا بالصور قبل وبعد.")}/>) : (<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {tr((portfolio.data ?? []).slice(0, 3).map((i) => (<Link key={i.id} to="/portfolio/$slug" params={{ slug: i.slug }} className="group overflow-hidden rounded-2xl border bg-card shadow-card lift">
                  {i.cover_image ? <MediaImage path={i.cover_image} alt={tr((pick(i, "title", lang) ?? ""))} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105"/> : <div className="flex aspect-[4/3] items-center justify-center bg-muted blueprint"><Camera className="h-8 w-8 text-muted-foreground/50"/></div>}
                  <div className="p-5">
                    <p className="text-xs font-semibold text-primary">{tr(projectTypeLabel(i.project_type))} · {tr(formatDate(i.completion_date, lang))}</p>
                    <h3 className="mt-1 font-bold group-hover:text-primary">{tr((pick(i, "title", lang) ?? ""))}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{tr((pick(i, "location", lang) ?? ""))}</p>
                  </div>
                </Link>)))}
            </div>)}
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto max-w-6xl px-4 pb-20">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl bg-brand-gradient p-8 text-primary-foreground shadow-glow md:p-12">
            <h3 className="text-3xl font-extrabold">{tr("مجتمعك يحتاج مشروعاً؟")}</h3>
            <p className="mt-3 leading-7 opacity-85">{tr("قدّم طلبك الآن وسيراجعه فريقنا الهندسي ويتواصل معكم.")}</p>
            <Button asChild variant="accent" className="mt-6"><Link to="/request">{tr("اطلب مشروعاً")}</Link></Button>
          </div>
          <div className="rounded-3xl border-2 border-accent bg-card p-8 md:p-12">
            <h3 className="text-3xl font-extrabold">{tr("تريد أن تدعم مشروعاً؟")}</h3>
            <p className="mt-3 leading-7 text-muted-foreground">{tr("تصفّح المشاريع المعتمدة واختر ما يناسبك، وسنتواصل معك لترتيب الدعم.")}</p>
            <Button asChild className="mt-6"><Link to="/projects">{tr("استعرض المشاريع")}</Link></Button>
          </div>
        </div>
      </section>

      <section className="border-t bg-secondary">
        <div className="container mx-auto max-w-6xl px-4 py-20">
          <SectionHeading eyebrow={tr("تواصل معنا")} title={tr("نسعد بتواصلكم")}/>
          <div className="mt-8"><ContactBlock /></div>
        </div>
      </section>
    </SiteLayout>);
}
