-- Anonymous unique-visitor tracking: one row per browser per day (Africa/Khartoum).
CREATE TABLE IF NOT EXISTS public.site_visits (
  visitor_id uuid NOT NULL,
  visit_date date NOT NULL DEFAULT (now() AT TIME ZONE 'Africa/Khartoum')::date,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (visitor_id, visit_date)
);
CREATE INDEX IF NOT EXISTS site_visits_date_idx ON public.site_visits(visit_date);
ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_visits FROM anon, authenticated;
GRANT ALL ON public.site_visits TO service_role;
CREATE POLICY "admin read visits" ON public.site_visits FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

-- Visitors record through this function only; no direct table access.
CREATE OR REPLACE FUNCTION public.record_visit(_visitor uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.site_visits (visitor_id) VALUES (_visitor) ON CONFLICT DO NOTHING;
$$;
REVOKE EXECUTE ON FUNCTION public.record_visit(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_visit(uuid) TO anon, authenticated;

-- Admin-only statistics.
CREATE OR REPLACE FUNCTION public.visitor_stats()
RETURNS TABLE(today bigint, month bigint, total bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE d date := (now() AT TIME ZONE 'Africa/Khartoum')::date;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN QUERY SELECT
    count(DISTINCT visitor_id) FILTER (WHERE visit_date = d),
    count(DISTINCT visitor_id) FILTER (WHERE visit_date >= date_trunc('month', d)::date),
    count(DISTINCT visitor_id)
  FROM public.site_visits;
END $$;
REVOKE EXECUTE ON FUNCTION public.visitor_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.visitor_stats() TO authenticated;
