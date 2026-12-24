-- M08 dodatna, povratna zaštita: dok tender ostaje SUBMITTED, izmjena iznosa,
-- valute ili current_revision mora odgovarati tačnoj odobrenoj reviziji.
-- Aditivno; ne prepisuje niti uklanja postojeće poslovne redove.
BEGIN;

CREATE FUNCTION public.tender_submitted_price_revision_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM 'SUBMITTED' OR NEW.status IS DISTINCT FROM 'SUBMITTED' THEN
    RETURN NEW;
  END IF;

  IF NEW.current_revision IS NOT DISTINCT FROM OLD.current_revision
     AND NEW.submitted_value_cents IS NOT DISTINCT FROM OLD.submitted_value_cents
     AND NEW.currency_code IS NOT DISTINCT FROM OLD.currency_code THEN
    RETURN NEW;
  END IF;

  IF NEW.current_revision < 1 OR NOT EXISTS (
      SELECT 1
        FROM public.tender_price_revisions r
       WHERE r.company_id = NEW.company_id
         AND r.tender_id = NEW.id
         AND r.revision = NEW.current_revision
         AND r.approved_at IS NOT NULL
         AND r.offered_value_cents = NEW.submitted_value_cents
         AND r.currency_code = NEW.currency_code
    ) THEN
      RAISE EXCEPTION 'TENDER_PRICE_APPROVAL_REQUIRED'
        USING ERRCODE = '23514',
              HINT = 'Cijena SUBMITTED tendera mora odgovarati odobrenoj reviziji.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER tender_submitted_price_revision_guard
  BEFORE UPDATE OF current_revision, submitted_value_cents, currency_code
  ON public.tenders
  FOR EACH ROW EXECUTE FUNCTION public.tender_submitted_price_revision_guard();

INSERT INTO public.schema_migrations (name)
VALUES ('20261127160000_m08_submitted_price_revision_guard')
ON CONFLICT DO NOTHING;

COMMIT;
