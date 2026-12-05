import { useI18n } from "@/lib/i18n";
import { CheckCircle2 } from "lucide-react";
import { computeFunding } from "@/lib/funding";
import { formatMoney, formatNumber } from "@/lib/constants";
export function FundingProgress({ target, received, compact = false }: {
    target: number | null;
    received: number | null;
    compact?: boolean;
}) {
    const { tr, lang, dir } = useI18n();
    const f = computeFunding(target, received);
    if (!f.target)
        return null;
    return (<div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        {f.complete ? (<span className="flex items-center gap-1.5 font-bold text-success"><CheckCircle2 className="h-4 w-4"/>{tr("اكتمل التمويل")}</span>) : (<span className="font-bold text-primary">{tr(formatNumber(f.percent, lang))}{tr("٪ ممول")}</span>)}
        {!compact && <span className="text-muted-foreground">{tr("الهدف:")}{" "}{tr(formatMoney(f.target, "SDG", lang))}</span>}
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={f.barPercent} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-all duration-700 ${f.complete ? "bg-success" : "bg-primary"}`} style={{ width: `${f.barPercent}%` }}/>
      </div>
      <div className="flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
        <span>{tr("المستلم:")}{" "}<b className="text-foreground">{tr(formatMoney(f.received, "SDG", lang))}</b></span>
        {!f.complete && <span>{tr("المتبقي:")}{" "}<b className="text-foreground">{tr(formatMoney(f.remaining, "SDG", lang))}</b></span>}
      </div>
    </div>);
}
