-- M08 F002: direktni SUBMITTED INSERT/status prelaz mora vezati ponudu za tačnu
-- odobrenu reviziju. Aditivno; ne prepisuje niti uklanja postojeće poslovne redove.
BEGIN;

CREATE FUNCTION public.tender_submission_approval_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM 'SUBMITTED' THEN
    RETURN NEW;
  END IF;

  -- Guard F002 pokriva samo ulazak u SUBMITTED. Izmjene cijene nakon predaje
  -- ostaju odvojena, povratna dodatna zaštita u zasebnoj migraciji.
  IF TG_OP = 'UPDATE' AND OLD.status = 'SUBMITTED' THEN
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
              HINT = 'SUBMITTED traži odobren current_revision koji odgovara ponuđenoj vrijednosti.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER tender_submission_approval_guard
  BEFORE INSERT OR UPDATE OF status
  ON public.tenders
  FOR EACH ROW EXECUTE FUNCTION public.tender_submission_approval_guard();

INSERT INTO public.schema_migrations (name)
VALUES ('20261127150000_m08_tender_submission_approval_guard')
ON CONFLICT DO NOTHING;

COMMIT;
