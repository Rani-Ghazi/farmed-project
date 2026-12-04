import { useI18n } from "@/lib/i18n";
import { createFileRoute, Outlet } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/admin/portfolio")({ component: () => {
        const { tr, lang, dir } = useI18n();
        return <Outlet />;
    } });
