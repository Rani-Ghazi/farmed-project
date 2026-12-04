import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const settingsQuery = queryOptions({
  queryKey: ["site_settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw error;
    return data;
  },
  staleTime: 60_000,
});

export const servicesQuery = queryOptions({
  queryKey: ["services", "public"],
  queryFn: async () => {
    const { data, error } = await supabase.from("services").select("*").eq("is_published", true).order("sort_order");
    if (error) throw error;
    return data;
  },
});

export const PROJECT_CARD_FIELDS =
  "id,slug,title,title_en,short_description_en,project_type,state,locality,village,short_description,estimated_cost,currency,beneficiaries,status,cover_image,is_featured,project_date,target_amount,received_amount,accepts_support";

export const publicProjectsQuery = queryOptions({
  queryKey: ["projects", "public"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("projects")
      .select(PROJECT_CARD_FIELDS)
      .eq("is_published", true)
      .eq("is_archived", false)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const portfolioQuery = queryOptions({
  queryKey: ["portfolio", "public"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("portfolio_items")
      .select("id,slug,title,title_en,short_description_en,project_type,location,completion_date,beneficiaries,cover_image,description,title_en,location_en,description_en")
      .eq("is_published", true)
      .order("completion_date", { ascending: false, nullsFirst: false });
    if (error) throw error;
    return data;
  },
});

export type ProjectCardData = {
  id: string; slug: string; title: string; title_en?: string | null; short_description_en?: string | null; project_type: string; state: string | null; locality: string | null;
  village: string | null; short_description: string | null; estimated_cost: number | null; currency: string;
  beneficiaries: number | null; status: string; cover_image: string | null; is_featured: boolean; project_date: string | null;
  target_amount: number | null; received_amount: number; accepts_support: boolean;
};
