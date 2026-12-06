import { adminHead } from "@/lib/i18n/head";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, ShieldCheck, UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EmptyState } from "@/components/site/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { formatDate } from "@/lib/constants";
export const Route = createFileRoute("/_authenticated/admin/users")({ head: ({ match }) => adminHead("المستخدمون", match.search.adminLang ?? "ar"), component: Users });
function Users() {
    const { tr, lang, dir } = useI18n();
    const qc = useQueryClient();
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const q = useQuery({
        queryKey: ["admins"],
        queryFn: async () => {
            const { data, error } = await supabase.rpc("list_admins");
            if (error)
                throw error;
            return data;
        },
    });
    async function grant(e: React.FormEvent) {
        e.preventDefault();
        if (!email.trim())
            return;
        setBusy(true);
        const { data, error } = await supabase.rpc("grant_admin_by_email", { _email: email.trim() });
        setBusy(false);
        if (error) {
            toast.error(tr("تعذّر منح الصلاحية"));
            return;
        }
        if (!data) {
            toast.error(tr("لا يوجد حساب مسجل بهذا البريد. يجب أن يسجل المستخدم أولاً."));
            return;
        }
        toast.success(tr("تم منح صلاحية الإدارة"));
        setEmail("");
        qc.invalidateQueries({ queryKey: ["admins"] });
    }
    async function revoke(userId: string) {
        const { error } = await supabase.rpc("revoke_admin", { _user_id: userId });
        if (error) {
            toast.error(error.message.includes("self") ? tr("لا يمكنك سحب صلاحيتك بنفسك") : tr("تعذّر السحب"));
            return;
        }
        toast.success(tr("تم سحب الصلاحية"));
        qc.invalidateQueries({ queryKey: ["admins"] });
    }
    return (<div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">{tr("المستخدمون")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{tr("إدارة حسابات الإدارة. لإضافة مدير جديد، يجب أن يكون لديه حساب مسجل في النظام أولاً.")}</p>

      <form onSubmit={grant} className="mt-8 flex flex-col gap-3 rounded-lg border bg-card p-5 shadow-card sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label>{tr("بريد المستخدم")}</Label>
          <Input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={tr("user@example.com")}/>
        </div>
        <Button type="submit" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin"/> : <UserPlus className="h-4 w-4"/>}{tr("منح صلاحية الإدارة")}</Button>
      </form>

      <div className="mt-8">
        {q.isLoading ? <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary"/></div>
            : !q.data?.length ? <EmptyState title={tr("لا يوجد مديرون")}/>
                : (<ul className="divide-y rounded-lg border bg-card shadow-card">
              {tr(q.data.map((a) => (<li key={a.user_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <ShieldCheck className="h-5 w-5 shrink-0 text-primary"/>
                    <div>
                      <p className="truncate font-semibold" dir="ltr">{tr(a.email)}</p>
                      <p className="text-xs text-muted-foreground">{tr("منذ")}{" "}{tr(formatDate(a.created_at, lang))}</p>
                    </div>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild><Button variant="ghost" size="sm" className="text-destructive"><UserMinus className="h-4 w-4"/>{tr("سحب الصلاحية")}</Button></AlertDialogTrigger>
                    <AlertDialogContent dir={dir}>
                      <AlertDialogHeader><AlertDialogTitle>{tr("سحب صلاحية الإدارة؟")}</AlertDialogTitle><AlertDialogDescription>{tr("لن يتمكن هذا المستخدم من الوصول للوحة التحكم.")}</AlertDialogDescription></AlertDialogHeader>
                      <AlertDialogFooter><AlertDialogCancel>{tr("إلغاء")}</AlertDialogCancel><AlertDialogAction onClick={() => revoke(a.user_id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{tr("سحب")}</AlertDialogAction></AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </li>)))}
            </ul>)}
      </div>
    </div>);
}
