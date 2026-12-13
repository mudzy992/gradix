BEGIN;

-- M09 P1-F001/P5: approved-fault estimates are planned amounts, not incurred external costs.
-- New orders retain the fault estimate in amount_cents but begin with zero actual cost.
CREATE OR REPLACE FUNCTION public.machine_fault_open_service_order()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, pg_temp
AS $fault_service_order$
DECLARE
  v_currency TEXT;
  v_order_id TEXT;
BEGIN
  IF NEW.status <> 'APPROVED' OR (TG_OP = 'UPDATE' AND OLD.status = 'APPROVED') THEN
    RETURN NEW;
  END IF;

  SELECT currency INTO v_currency FROM public.companies WHERE id = NEW.company_id;

  v_order_id := 'svo_' || replace(gen_random_uuid()::text, '-', '');

  INSERT INTO public.service_orders
    (id, company_id, machine_id, fault_id, partner_id, description, amount_cents,
     currency_code, created_by, origin, kind, priority, project_id,
     external_cost_cents, total_cost_cents)
  VALUES (
    v_order_id,
    NEW.company_id,
    NEW.machine_id,
    NEW.id,
    NEW.partner_id,
    left('Servis po kvaru: ' || NEW.title, 2000),
    NEW.estimated_cost_cents,
    CASE WHEN NEW.estimated_cost_cents IS NULL THEN NULL ELSE COALESCE(v_currency, 'BAM') END,
    NEW.updated_by,
    'FAULT',
    CASE WHEN NEW.partner_id IS NULL THEN 'INTERNAL' ELSE 'EXTERNAL' END,
    NEW.priority,
    NEW.project_id,
    0,
    0
  )
  ON CONFLICT (company_id, fault_id) WHERE fault_id IS NOT NULL DO NOTHING
  RETURNING id INTO v_order_id;

  IF v_order_id IS NOT NULL THEN
    UPDATE public.machine_faults SET service_order_id = v_order_id WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$fault_service_order$;

INSERT INTO public.schema_migrations(name)
VALUES ('20261202100000_m09_fault_estimate_actual_separation')
ON CONFLICT DO NOTHING;

COMMIT;
