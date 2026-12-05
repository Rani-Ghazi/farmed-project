import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FundingProgress } from "@/components/site/FundingProgress";
import { formatDate, formatMoney } from "@/lib/constants";
const STATUS: Record<string, {
    l: string;
    c: string;
}> = {
    pending: { l: "قيد التأكيد", c: "bg-accent/15 text-accent-foreground" },
    confirmed: { l: "مؤكدة", c: "bg-success/15 text-success" },
    rejected: { l: "مرفوضة", c: "bg-destructive/15 text-destructive" },
};
export function ContributionsPanel({ projectId }: {
    projectId: string;
}) {
    const { tr, lang, dir } = useI18n();
    const qc = useQueryClient();
    const [f, setF] = useState({ donor_name: "", phone: "", email: "", amount: "", contributed_at: "", admin_notes: "" });
    const [busy, setBusy] = useState(false);
    const proj = useQuery({
        queryKey: ["projectFunding", projectId],
        queryFn: async () => {
            const { data, error } = await supabase.from("projects").select("target_amount,received_amount").eq("id", projectId).single();
            if (error)
                throw error;
            return data;
        },
    });
    const list = useQuery({
        queryKey: ["contributions", projectId],
        queryFn: async () => {
            const { data, error } = await supabase.from("contributions").select("*").eq("project_id", projectId).order("contributed_at", { ascending: false });
            if (error)
                throw error;
            return data;
        },
    });
    const refresh = () => {
        qc.invalidateQueries({ queryKey: ["contributions", projectId] });
        qc.invalidateQueries({ queryKey: ["projectFunding", projectId] });
        qc.invalidateQueries({ queryKey: ["projects", "public"] });
    };
    async function add() {
        if (!f.donor_name.trim() || !f.phone.trim() || !(Number(f.amount) > 0)) {
            toast.error(tr("الاسم والهاتف والمبلغ مطلوبة"));
            return;
        }
        setBusy(true);
        const { error } = await supabase.from("contributions").insert({
            project_id: projectId, donor_name: f.donor_name.trim(), phone: f.phone.trim(), email: f.email || null,
            amount: Number(f.amount), admin_notes: f.admin_notes || null, ...(f.contributed_at ? { contributed_at: f.contributed_at } : {}),
        });
        setBusy(false);
        if (error) {
            toast.error(tr("تعذّر إضافة المساهمة"));
            return;
        }
        setF({ donor_name: "", phone: "", email: "", amount: "", contributed_at: "", admin_notes: "" });
        toast.success(tr("أضيفت المساهمة (قيد التأكيد)"));
        refresh();
    }
    async function setStatus(id: string, status: "pending" | "confirmed" | "rejected") {
        const { error } = await supabase.from("contributions").update({ status }).eq("id", id);
        if (error) {
            toast.error(tr("تعذّر التحديث"));
            return;
        }
        toast.success(status === "confirmed" ? tr("تم تأكيد المساهمة وتحديث التمويل") : tr("تم تحديث الحالة"));
        refresh();
    }
    async function del(id: string) {
        const { error } = await supabase.from("contributions").delete().eq("id", id);
        if (!error)
            refresh();
    }
    return (<section className="space-y-5 rounded-lg border bg-card p-6 shadow-card">
      <h2 className="font-bold">{tr("التمويل وسجل المساهمات")}</h2>
      {proj.data && (proj.data.target_amount ? <FundingProgress target={proj.data.target_amount} received={proj.data.received_amount}/> : <p className="text-sm text-muted-foreground">{tr("حدّد المبلغ المستهدف ثم احفظ المشروع لعرض مؤشر التمويل.")}</p>)}
      <p className="text-xs text-muted-foreground">{tr("لا يُحتسب أي مبلغ في التمويل إلا بعد تأكيد استلامه.")}</p>
      <div className="grid gap-3 rounded-md border bg-secondary/40 p-4 sm:grid-cols-3">
        <Input placeholder={tr("اسم المتبرع *")} value={f.donor_name} onChange={(e) => setF({ ...f, donor_name: e.target.value })}/>
        <Input placeholder={tr("رقم الهاتف *")} dir="ltr" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })}/>
        <Input placeholder={tr("البريد (اختياري)")} dir="ltr" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })}/>
        <Input placeholder={tr("المبلغ (جنيه) *")} type="number" min={1} dir="ltr" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })}/>
        <Input type="date" dir="ltr" value={f.contributed_at} onChange={(e) => setF({ ...f, contributed_at: e.target.value })}/>
        <Input placeholder={tr("ملاحظات")} value={f.admin_notes} onChange={(e) => setF({ ...f, admin_notes: e.target.value })}/>
        <Button onClick={add} disabled={busy} className="sm:col-span-3">{busy ? <Loader2 className="h-4 w-4 animate-spin"/> : <Plus className="h-4 w-4"/>}{tr("إضافة مساهمة")}</Button>
      </div>
      {list.isLoading ? <Loader2 className="h-5 w-5 animate-spin text-primary"/> : !list.data?.length ? (<p className="text-sm text-muted-foreground">{tr("لا توجد مساهمات بعد.")}</p>) : (<ul className="divide-y rounded-md border">
          {tr(list.data.map((c) => (<li key={c.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 text-sm">
                <p className="break-words font-semibold">{tr(c.donor_name)} — {tr(formatMoney(c.amount, "SDG", lang))}</p>
                <p className="break-words text-xs text-muted-foreground" dir="auto">{tr(c.phone)}{c.email ? ` · ${c.email}` : ""} · {tr(formatDate(c.contributed_at, lang))}</p>
                {c.admin_notes && <p className="break-words text-xs text-muted-foreground">{tr(c.admin_notes)}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded px-2 py-0.5 text-xs font-semibold ${STATUS[c.status]?.c}`}>{tr(STATUS[c.status]?.l)}</span>
                {c.status !== "confirmed" && <Button size="sm" variant="outline" onClick={() => setStatus(c.id, "confirmed")}><Check className="h-4 w-4"/>{tr("تأكيد")}</Button>}
                {c.status !== "rejected" && <Button size="sm" variant="outline" onClick={() => setStatus(c.id, "rejected")}><X className="h-4 w-4"/>{tr("رفض")}</Button>}
                <Button size="icon" variant="ghost" aria-label={tr("حذف")} onClick={() => del(c.id)}><Trash2 className="h-4 w-4"/></Button>
              </div>
            </li>)))}
        </ul>)}
    </section>);
}
