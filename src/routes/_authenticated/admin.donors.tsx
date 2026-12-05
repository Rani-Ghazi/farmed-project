import { adminHead } from "@/lib/i18n/head";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EmptyState, ErrorState, StatusBadge } from "@/components/site/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { CONTACT_METHODS, DONOR_STATUSES, donorStatusLabel, formatDate, formatMoney } from "@/lib/constants";
import type { Database } from "@/integrations/supabase/types";
import type { DonorStatus } from "@/lib/constants";
export const Route = createFileRoute("/_authenticated/admin/donors")({ head: ({ match }) => adminHead("طلبات المتبرعين", match.search.adminLang ?? "ar"), component: Donors });
type Donor = Database["public"]["Tables"]["donor_requests"]["Row"] & {
    projects: {
        title: string;
        slug: string;
    } | null;
};
function Donors() {
    const { tr, lang, dir } = useI18n();
    const qc = useQueryClient();
    const [q, setQ] = useState("");
    const [status, setStatus] = useState("all");
    const [selected, setSelected] = useState<Donor | null>(null);
    const [editStatus, setEditStatus] = useState<DonorStatus>("new");
    const [notes, setNotes] = useState("");
    const [busy, setBusy] = useState(false);
    const query = useQuery({
        queryKey: ["adminDonors"],
        queryFn: async () => {
            const { data, error } = await supabase.from("donor_requests").select("*, projects(title, slug)").order("created_at", { ascending: false });
            if (error)
                throw error;
            return data as Donor[];
        },
    });
    const rows = (query.data ?? []).filter((r) => {
        if (status !== "all" && r.status !== status)
            return false;
        if (q && !`${r.full_name} ${r.phone} ${r.email ?? ""}`.includes(q))
            return false;
        return true;
    });
    function open(d: Donor) {
        setSelected(d);
        setEditStatus(d.status);
        setNotes(d.admin_notes ?? "");
    }
    async function save() {
        if (!selected)
            return;
        setBusy(true);
        const { error } = await supabase.from("donor_requests").update({ status: editStatus, admin_notes: notes || null }).eq("id", selected.id);
        setBusy(false);
        if (error) {
            toast.error(tr("تعذّر الحفظ"));
            return;
        }
        toast.success(tr("تم الحفظ"));
        qc.invalidateQueries({ queryKey: ["adminDonors"] });
        setSelected(null);
    }
    async function remove() {
        if (!selected)
            return;
        const { error } = await supabase.from("donor_requests").delete().eq("id", selected.id);
        if (error) {
            toast.error(tr("تعذّر الحذف"));
            return;
        }
        toast.success(tr("تم الحذف"));
        qc.invalidateQueries({ queryKey: ["adminDonors"] });
        setSelected(null);
    }
    return (<div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold">{tr("طلبات المتبرعين")}</h1>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Input placeholder={tr("بحث بالاسم أو الهاتف...")} value={q} onChange={(e) => setQ(e.target.value)} className="sm:max-w-xs"/>
        <Select value={status} onValueChange={setStatus} dir={dir}>
          <SelectTrigger className="sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{tr("كل الحالات")}</SelectItem>
            {tr(DONOR_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{tr(s.label)}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>
      <div className="mt-6">
        {query.isLoading ? <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary"/></div>
            : query.isError ? <ErrorState />
                : rows.length === 0 ? <EmptyState title={tr("لا توجد طلبات دعم")} description={tr("ستظهر هنا طلبات الراغبين في دعم المشاريع.")}/>
                    : (<div className="grid gap-3">
              {tr(rows.map((r) => (<button key={r.id} onClick={() => open(r)} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4 text-start shadow-card transition-colors hover:border-primary">
                  <div>
                    <p className="font-bold">{tr(r.full_name)}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {r.projects?.title ?? tr("دعم عام")} · <span dir="ltr">{tr(r.phone)}</span>
                      {r.intended_amount != null && <> · {tr(formatMoney(r.intended_amount, "SDG", lang))}</>}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">{tr(formatDate(r.created_at, lang))}</span>
                    <StatusBadge status={r.status} label={tr(donorStatusLabel(r.status))}/>
                  </div>
                </button>)))}
            </div>)}
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side="left" dir={dir} className="w-full overflow-y-auto sm:max-w-md">
          {selected && (<>
              <SheetHeader className="text-start"><SheetTitle>{tr(selected.full_name)}</SheetTitle></SheetHeader>
              <dl className="mt-6 space-y-3 text-sm">
                <Row k={tr("المشروع")} v={selected.projects ? <Link to="/projects/$slug" params={{ slug: selected.projects.slug }} className="text-primary underline">{tr(selected.projects.title)}</Link> : tr("دعم عام")}/>
                <Row k={tr("الهاتف")} v={<span dir="ltr">{tr(selected.phone)}</span>}/>
                <Row k={tr("البريد")} v={selected.email ?? "—"}/>
                <Row k={tr("المبلغ المنوي")} v={formatMoney(selected.intended_amount, "SDG", lang)}/>
                <Row k={tr("طريقة التواصل")} v={CONTACT_METHODS.find((m) => m.value === selected.contact_method)?.label ?? selected.contact_method}/>
                <Row k={tr("التاريخ")} v={formatDate(selected.created_at, lang)}/>
              </dl>
              {selected.message && (<div className="mt-4 rounded-md bg-muted p-3 text-sm leading-6">{tr(selected.message)}</div>)}
              <div className="mt-6 space-y-1.5">
                <Label>{tr("الحالة")}</Label>
                <Select value={editStatus} onValueChange={(v) => setEditStatus(v as DonorStatus)} dir={dir}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{tr(DONOR_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{tr(s.label)}</SelectItem>))}</SelectContent>
                </Select>
              </div>
              <div className="mt-4 space-y-1.5">
                <Label>{tr("ملاحظات داخلية")}</Label>
                <Textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)}/>
              </div>
              <Button className="mt-4 w-full" onClick={save} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin"/>}{tr("حفظ")}</Button>
              <AlertDialog>
                <AlertDialogTrigger asChild><Button variant="ghost" className="mt-2 w-full text-destructive"><Trash2 className="h-4 w-4"/>{tr("حذف الطلب")}</Button></AlertDialogTrigger>
                <AlertDialogContent dir={dir}>
                  <AlertDialogHeader><AlertDialogTitle>{tr("حذف طلب الدعم؟")}</AlertDialogTitle><AlertDialogDescription>{tr("لا يمكن التراجع عن هذا الإجراء.")}</AlertDialogDescription></AlertDialogHeader>
                  <AlertDialogFooter><AlertDialogCancel>{tr("إلغاء")}</AlertDialogCancel><AlertDialogAction onClick={remove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{tr("حذف")}</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>)}
        </SheetContent>
      </Sheet>
    </div>);
}
function Row({ k, v }: {
    k: string;
    v: React.ReactNode;
}) {
    const { tr, lang, dir } = useI18n();
    return <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{tr(k)}</dt><dd className="font-semibold">{tr(v)}</dd></div>;
}
