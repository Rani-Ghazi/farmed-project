import { pick, useI18n } from "@/lib/i18n";
import { Link } from "@tanstack/react-router";
import { MapPin, Users, Wallet } from "lucide-react";
import { MediaImage } from "./media";
import { StatusBadge } from "./common";
import { FundingProgress } from "./FundingProgress";
import { formatMoney, formatNumber, projectTypeLabel, requestStatusLabel } from "@/lib/constants";
import type { ProjectCardData } from "@/lib/queries";
export function ProjectCard({ p }: {
    p: ProjectCardData;
}) {
    const { tr, lang, dir } = useI18n();
    const loc = [p.village, p.locality, p.state].filter(Boolean).join(tr("، "));
    return (<Link to="/projects/$slug" params={{ slug: p.slug }} className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-card lift">
      <div className="relative overflow-hidden">
        <MediaImage path={p.cover_image} alt={tr((pick(p, "title", lang) ?? ""))} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105"/>
        <span className="absolute start-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-xs font-semibold backdrop-blur text-ink-foreground">
          {tr(projectTypeLabel(p.project_type))}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold leading-snug group-hover:text-primary">{tr((pick(p, "title", lang) ?? ""))}</h3>
          <StatusBadge status={p.status} label={tr(requestStatusLabel(p.status))}/>
        </div>
        {(pick(p, "short_description", lang) ?? "") && <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{tr((pick(p, "short_description", lang) ?? ""))}</p>}
        <div className="mt-auto pt-4"><FundingProgress compact target={p.target_amount} received={p.received_amount}/></div>
        <dl className="mt-4 grid grid-cols-1 gap-2 border-t pt-4 text-sm">
          {loc && <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4 text-primary"/>{tr(loc)}</div>}
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2"><Wallet className="h-4 w-4 text-primary"/><b>{tr(formatMoney(p.estimated_cost, p.currency, lang))}</b></span>
            <span className="flex items-center gap-1.5 text-muted-foreground"><Users className="h-4 w-4"/>{tr(formatNumber(p.beneficiaries, lang))}{" "}{tr("مستفيد")}</span>
          </div>
        </dl>
      </div>
    </Link>);
}
