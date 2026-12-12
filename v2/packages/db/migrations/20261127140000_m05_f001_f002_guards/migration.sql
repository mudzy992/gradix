-- M05 P1: enforce fault approval and approved-fault service-order linkage.
-- Additive triggers only; existing rows and data are unchanged.
BEGIN;

CREATE OR REPLACE FUNCTION public.machine_fault_approval_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, pg_temp
AS $fault_approval_guard$
DECLARE
  v_threshold BIGINT;
  v_has_approved_request BOOLEAN;
BEGIN
  IF NEW.status IS DISTINCT FROM 'APPROVED' THEN
    RETURN NEW;
  END IF;

  SELECT c.fault_approval_threshold_cents
    INTO v_threshold
    FROM public.companies c
   WHERE c.id = NEW.company_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FAULT_APPROVAL_REQUIRED' USING ERRCODE = '23514';
  END IF;

  -- Below-threshold and unknown-cost behavior are outside this phase; preserve both.
  -- Equality is approval-required: only known amounts >= the company threshold need a request.
  IF NEW.estimated_cost_cents IS NULL OR NEW.estimated_cost_cents < v_threshold THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1
      FROM public.approval_requests ar
     WHERE ar.company_id = NEW.company_id
       AND ar.subject_type = 'machine_fault'
       AND ar.subject_id = NEW.id
       AND ar.status = 'APPROVED'
       AND ar.amount_cents = NEW.estimated_cost_cents
       AND ar.currency_code = NEW.currency_code
  ) INTO v_has_approved_request;

  IF NOT v_has_approved_request THEN
    RAISE EXCEPTION 'FAULT_APPROVAL_REQUIRED' USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$fault_approval_guard$;

CREATE TRIGGER machine_fault_approval_guard
  BEFORE INSERT OR UPDATE OF status, estimated_cost_cents, currency_code
  ON public.machine_faults
  FOR EACH ROW
  EXECUTE FUNCTION public.machine_fault_approval_guard();

CREATE OR REPLACE FUNCTION public.service_order_fault_approval_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, pg_temp
AS $service_order_fault_guard$
DECLARE
  v_fault_status TEXT;
  v_fault_machine_id TEXT;
  v_fault_project_id TEXT;
BEGIN
  IF NEW.fault_id IS NULL THEN
    IF NEW.origin = 'FAULT' THEN
      RAISE EXCEPTION 'FAULT_NOT_APPROVED' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;

  SELECT f.status, f.machine_id, f.project_id
    INTO v_fault_status, v_fault_machine_id, v_fault_project_id
    FROM public.machine_faults f
   WHERE f.company_id = NEW.company_id
     AND f.id = NEW.fault_id
   FOR SHARE;

  IF NOT FOUND OR v_fault_status IS DISTINCT FROM 'APPROVED'
     OR v_fault_machine_id IS DISTINCT FROM NEW.machine_id
     OR v_fault_project_id IS DISTINCT FROM NEW.project_id THEN
    RAISE EXCEPTION 'FAULT_NOT_APPROVED' USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$service_order_fault_guard$;

CREATE TRIGGER service_orders_fault_approval_guard
  BEFORE INSERT OR UPDATE OF company_id, machine_id, project_id, fault_id, origin
  ON public.service_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.service_order_fault_approval_guard();

INSERT INTO public.schema_migrations (name)
VALUES ('20261127140000_m05_f001_f002_guards')
ON CONFLICT DO NOTHING;

COMMIT;
