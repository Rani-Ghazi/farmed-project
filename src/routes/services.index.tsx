import { localizeHead } from "@/lib/i18n/head";
import { pick, useI18n } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Hammer } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/site/common";
import { MediaImage } from "@/components/site/media";
import { servicesQuery } from "@/lib/queries";
import { serviceIcon } from "@/lib/icons";
export const Route = createFileRoute("/services/")({
    head: ({ match }) => localizeHead(({
        meta: [
            { title: "خدماتنا — فارمد الهندسية" },
            { name: "description", content: "المبردات الحرارية، حفر الآبار، الطاقة الشمسية، وصيانة الآبار — خدمات فارمد الهندسية." },
            { property: "og:title", content: "خدماتنا — فارمد الهندسية" },
            { property: "og:description", content: "حلول هندسية للمياه والطاقة تخدم المجتمعات في السودان." },
        ],
    }), match.search.lang ?? (match.search.adminLang ?? "ar")),
    component: Services,
});
function Services() {
    const { tr, lang, dir } = useI18n();
    const { data, isLoading, isError } = useQuery(servicesQuery);
    return (<SiteLayout>
      <PageHeader eyebrow={tr("خدماتنا")} title={tr("حلول هندسية للمياه والطاقة")} description={tr("نقدّم خدمات متكاملة من الدراسة والتصميم حتى التنفيذ والصيانة.")}/>
      <section className="container mx-auto max-w-6xl px-4 py-16">
        {isLoading ? <LoadingState /> : isError ? <ErrorState /> : !data?.length ? <EmptyState title={tr("لا توجد خدمات حالياً")}/> : (<div className="grid gap-6 md:grid-cols-2">
            {tr(data.map((s) => {
                const Icon = serviceIcon[s.project_type ?? "other"] ?? Hammer;
                return (<Link key={s.id} to="/services/$slug" params={{ slug: s.slug }} className="group flex flex-col overflow-hidden rounded-lg border bg-card shadow-card sm:flex-row">
                  <MediaImage path={s.image_url} alt={tr((pick(s, "name", lang) ?? ""))} className="aspect-video w-full sm:aspect-auto sm:w-48"/>
                  <div className="flex flex-1 flex-col p-6">
                    <Icon className="h-6 w-6 text-primary"/>
                    <h2 className="mt-3 text-xl font-bold group-hover:text-primary">{tr((pick(s, "name", lang) ?? ""))}</h2>
                    <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{tr((pick(s, "short_description", lang) ?? ""))}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">{tr("التفاصيل")}<ArrowLeft className="h-4 w-4 ltr:rotate-180"/></span>
                  </div>
                </Link>);
            }))}
          </div>)}
      </section>
    </SiteLayout>);
}
