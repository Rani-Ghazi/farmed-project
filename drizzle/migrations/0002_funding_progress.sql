CREATE TYPE public.contribution_status AS ENUM ('pending','confirmed','rejected');

ALTER TABLE public.projects
  ADD COLUMN target_amount numeric,
  ADD COLUMN received_amount numeric NOT NULL DEFAULT 0,
  ADD COLUMN accepts_support boolean NOT NULL DEFAULT true;
UPDATE public.projects SET target_amount = estimated_cost WHERE target_amount IS NULL;
ALTER TABLE public.projects
  ADD COLUMN funding_percentage numeric GENERATED ALWAYS AS (
    CASE WHEN target_amount IS NULL OR target_amount <= 0 THEN 0
    ELSE round(received_amount / target_amount * 100, 2) END) STORED,
  ADD COLUMN remaining_amount numeric GENERATED ALWAYS AS (
    CASE WHEN target_amount IS NULL THEN NULL ELSE greatest(target_amount - received_amount, 0) END) STORED;

CREATE TABLE public.contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  donor_request_id uuid REFERENCES public.donor_requests(id) ON DELETE SET NULL,
  donor_name text NOT NULL,
  phone text NOT NULL,
  email text,
  amount numeric NOT NULL CHECK (amount > 0),
  contributed_at date NOT NULL DEFAULT current_date,
  status public.contribution_status NOT NULL DEFAULT 'pending',
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contributions TO authenticated;
GRANT ALL ON public.contributions TO service_role;
ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin manage contributions" ON public.contributions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE INDEX contributions_project_idx ON public.contributions(project_id);
CREATE TRIGGER contributions_updated_at BEFORE UPDATE ON public.contributions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.recalc_project_funding(_project uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.projects SET received_amount = COALESCE((
    SELECT sum(amount) FROM public.contributions WHERE project_id = _project AND status = 'confirmed'),0)
  WHERE id = _project;
$$;
REVOKE EXECUTE ON FUNCTION public.recalc_project_funding(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.contributions_sync_funding()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP IN ('UPDATE','DELETE') THEN PERFORM public.recalc_project_funding(OLD.project_id); END IF;
  IF TG_OP IN ('INSERT','UPDATE') THEN PERFORM public.recalc_project_funding(NEW.project_id); END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER contributions_funding AFTER INSERT OR UPDATE OR DELETE ON public.contributions
  FOR EACH ROW EXECUTE FUNCTION public.contributions_sync_funding();

-- received_amount is derived only from confirmed contributions
CREATE OR REPLACE FUNCTION public.projects_protect_received()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF pg_trigger_depth() <= 1 THEN
    IF TG_OP = 'INSERT' THEN NEW.received_amount := 0;
    ELSE NEW.received_amount := OLD.received_amount; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER projects_protect_received BEFORE INSERT OR UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.projects_protect_received();