import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTender, decideTenderParticipation, getTender, patchTender } from "./tender-service";
import { putTenderOutcome } from "./tender-outcome-service";
import { createTenderPriceRevision } from "./tender-pricing";
import { createTenderWorld, newTenderId } from "./tender-lifecycle-fixtures";

const appUrl = process.env.DATABASE_URL;
const adminUrl = process.env.DATABASE_ADMIN_URL;
const describeDb = appUrl && adminUrl ? describe : describe.skip;

/**
 * Pravila tendera na nivou baze (F7, spec 08 §1.1/7 i §1.2/6).
 *
 * F2 je imao jedno stanje `DRAFT`; zaključani tok ima devet statusa i kapije između njih, pa
 * testovi provjeravaju KAPIJE, a ne pojedinačne prelaske: bez odluke nema pripreme, bez roka i
 * kontrolne liste nema predaje.
 */
describeDb("F7 tender rules (PostgreSQL)", () => {
  const world = createTenderWorld();
  const { owner, accountant, partnerA, companyA, companyB, otherCompany } = world;
  const RUN = world.run;
  const app = new Pool({ connectionString: appUrl, max: 4 });
  const admin = new Pool({ connectionString: adminUrl, max: 2 });

  beforeAll(() => world.seed(admin));
  afterAll(async () => {
    await world.teardown(admin);
    await app.end();
    await admin.end();
  });

  async function tenderInPreparation(title: string, withDeadlines = true): Promise<string> {
    const id = await newTenderId(app, owner, partnerA, title);
    expect(await createTenderPriceRevision(app, owner, id, {
      markupPct: "20.00", riskReservePct: "0.00", discountPct: "0.00", reason: "Odobrena testna osnova",
    })).toMatchObject({ outcome: "OK", needsApproval: false });
    expect((await patchTender(app, owner, id, { status: "GO_NO_GO" })).outcome).toBe("OK");
    expect(await decideTenderParticipation(app, owner, id, { participate: true, reason: "Učešće" }))
      .toMatchObject({ outcome: "OK" });
    const preparation = withDeadlines
      ? await patchTender(app, owner, id, {
          status: "PREPARATION",
          deadlineAt: "2027-01-15T12:00:00.000Z",
          questionsDeadlineAt: "2027-01-05T12:00:00.000Z",
        })
      : await patchTender(app, owner, id, { status: "PREPARATION" });
    expect(preparation.outcome).toBe("OK");
    return id;
  }

  it("novi tender je OPPORTUNITY, a ne DRAFT", async () => {
    const id = await newTenderId(app, owner, partnerA, `Novi ${RUN}`);
    const row = await admin.query<{ status: string; submitted_at: string | null }>(
      `SELECT status, submitted_at::text FROM public.tenders WHERE id = $1`,
      [id],
    );
    expect(row.rows[0]?.status).toBe("OPPORTUNITY");
    expect(row.rows[0]?.submitted_at).toBeNull();
  });

  it("submitted_at se postavlja tek na prelasku u SUBMITTED", async () => {
    const id = await newTenderId(app, owner, partnerA, `Most ${RUN}`);
    expect((await patchTender(app, owner, id, { status: "GO_NO_GO" })).outcome).toBe("OK");
    expect((await patchTender(app, owner, id, { status: "PREPARATION" })).outcome).toBe("CONFLICT");
    expect((await patchTender(app, owner, id, { status: "WON" })).outcome).toBe("CONFLICT");
    const row = await admin.query<{ status: string; submitted_at: string | null }>(
      `SELECT status, submitted_at::text FROM public.tenders WHERE id = $1`,
      [id],
    );
    expect(row.rows[0]?.status).toBe("GO_NO_GO");
    expect(row.rows[0]?.submitted_at).toBeNull();
  });

  it("nedozvoljen prelaz ne mijenja status", async () => {
    const id = await newTenderId(app, owner, partnerA, `Skok ${RUN}`);
    expect(await patchTender(app, owner, id, { status: "WON" })).toMatchObject({
      outcome: "CONFLICT",
      code: "TENDER_INVALID_STATUS",
    });
    const row = await admin.query<{ status: string }>(`SELECT status FROM public.tenders WHERE id = $1`, [id]);
    expect(row.rows[0]?.status).toBe("OPPORTUNITY");
  });

  it("DB guard blocks a direct SUBMITTED update without an approved current_revision", async () => {
    const id = await newTenderId(app, owner, partnerA, `DB guard ${RUN}`);
    expect((await patchTender(app, owner, id, { status: "GO_NO_GO" })).outcome).toBe("OK");
    expect((await decideTenderParticipation(app, owner, id, { participate: true, reason: "Učešće" })).outcome)
      .toBe("OK");
    expect((await patchTender(app, owner, id, {
      status: "PREPARATION",
      deadlineAt: "2027-01-15T12:00:00.000Z",
    })).outcome).toBe("OK");

    await expect(admin.query(
      `UPDATE public.tenders SET status = 'SUBMITTED' WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    )).rejects.toThrow(/TENDER_PRICE_APPROVAL_REQUIRED/);
    const row = await admin.query<{
      status: string; submitted_at: string | null; current_revision: number; submitted_value_cents: string;
    }>(
      `SELECT status, submitted_at::text, current_revision, submitted_value_cents::text
         FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    expect(row.rows[0]).toEqual({
      status: "PREPARATION", submitted_at: null, current_revision: 0, submitted_value_cents: "2000",
    });
    const audit = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.audit_events
        WHERE company_id = $1 AND entity_id = $2 AND action = 'tender.status_changed'
          AND metadata->>'to' = 'SUBMITTED'`,
      [companyA, id],
    );
    expect(audit.rows[0]?.n).toBe(0);
  });

  it("DB guard blocks direct insertion in SUBMITTED without an approved current_revision", async () => {
    const id = `tnd_direct_submitted_${RUN}`;

    await expect(admin.query(
      `INSERT INTO public.tenders
         (id, company_id, title, partner_id, submitted_value_cents, currency_code, status, created_by, updated_by)
       VALUES ($1, $2, 'Direct submitted bypass', $3, 2000, 'BAM', 'SUBMITTED', $4, $4)`,
      [id, companyA, partnerA, owner.userId],
    )).rejects.toThrow(/TENDER_PRICE_APPROVAL_REQUIRED/);
    const row = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    expect(row.rows[0]?.n).toBe(0);
    const audit = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.audit_events
        WHERE company_id = $1 AND entity_id = $2`,
      [companyA, id],
    );
    expect(audit.rows[0]?.n).toBe(0);
  });

  it.each([
    { field: "submitted_value_cents", value: "9999" },
    { field: "currency_code", value: "USD" },
    { field: "current_revision", value: "2" },
  ])("DB guard rejects an unapproved $field change after SUBMITTED", async ({ field, value }) => {
    const id = await tenderInPreparation(`DB guard nakon predaje ${field} ${RUN}`);
    await admin.query(
      `UPDATE public.tenders SET status = 'SUBMITTED' WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    const before = await admin.query<{
      status: string; current_revision: number; submitted_value_cents: string; currency_code: string;
    }>(
      `SELECT status, current_revision, submitted_value_cents::text, currency_code
         FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );

    await expect(admin.query(
      `UPDATE public.tenders SET ${field} = $3 WHERE company_id = $1 AND id = $2`,
      [companyA, id, value],
    )).rejects.toThrow(/TENDER_PRICE_APPROVAL_REQUIRED/);
    const after = await admin.query<{
      status: string; current_revision: number; submitted_value_cents: string; currency_code: string;
    }>(
      `SELECT status, current_revision, submitted_value_cents::text, currency_code
         FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    expect(after.rows[0]).toEqual(before.rows[0]);
  });

  it("DB guard dopušta predaju kad current_revision, iznos i odobrenje odgovaraju", async () => {
    const id = await tenderInPreparation(`DB odobrena cijena ${RUN}`);

    await admin.query(
      `UPDATE public.tenders SET status = 'SUBMITTED' WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    const row = await admin.query<{ status: string; current_revision: number; submitted_value_cents: string }>(
      `SELECT status, current_revision, submitted_value_cents::text FROM public.tenders
        WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    expect(row.rows[0]).toEqual({ status: "SUBMITTED", current_revision: 1, submitted_value_cents: "0" });
  });

  it("SUBMITTED bez roka odbija cijeli PATCH bez promjene reda ili statusnog audita", async () => {
    const id = await tenderInPreparation(`Bez roka ${RUN}`, false);
    const before = await admin.query<{
      status: string; submitted_at: string | null; updated_at: string;
    }>(
      `SELECT status, submitted_at::text, updated_at::text FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );

    expect(await patchTender(app, owner, id, { status: "SUBMITTED" })).toMatchObject({
      outcome: "VALIDATION_FAILED",
      code: "TENDER_DEADLINE_REQUIRED",
    });
    const after = await admin.query<{
      status: string; submitted_at: string | null; updated_at: string;
    }>(
      `SELECT status, submitted_at::text, updated_at::text FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    expect(after.rows[0]).toEqual(before.rows[0]);
    const audit = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.audit_events
        WHERE company_id = $1 AND entity_id = $2 AND action = 'tender.status_changed'
          AND metadata->>'to' = 'SUBMITTED'`,
      [companyA, id],
    );
    expect(audit.rows[0]?.n).toBe(0);
  });

  it("ponovljena PREPARATION PATCH ne duplira rokove niti statusni audit", async () => {
    const id = await tenderInPreparation(`Ponovljena priprema ${RUN}`);
    expect(await patchTender(app, owner, id, {
      status: "PREPARATION",
      deadlineAt: "2027-01-15T12:00:00.000Z",
      questionsDeadlineAt: "2027-01-05T12:00:00.000Z",
    })).toMatchObject({ outcome: "OK" });

    const obligations = await admin.query<{ code: string; n: number }>(
      `SELECT ot.code, count(*)::int AS n
         FROM public.obligations o JOIN public.obligation_types ot
           ON ot.company_id = o.company_id AND ot.id = o.type_id
        WHERE o.company_id = $1 AND o.tender_id = $2 AND o.superseded_by IS NULL
          AND ot.code = ANY($3::text[])
        GROUP BY ot.code ORDER BY ot.code`,
      [companyA, id, ["TENDER_DEADLINE", "TENDER_QUESTIONS"]],
    );
    expect(obligations.rows).toEqual([
      { code: "TENDER_DEADLINE", n: 1 },
      { code: "TENDER_QUESTIONS", n: 1 },
    ]);
    const statusAudit = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.audit_events
        WHERE company_id = $1 AND entity_id = $2 AND action = 'tender.status_changed'
          AND metadata->>'to' = 'PREPARATION'`,
      [companyA, id],
    );
    expect(statusAudit.rows[0]?.n).toBe(1);
  });

  it("terminalni status bez ishoda se odbija bez statusnog audita", async () => {
    const id = await tenderInPreparation(`Bez ishoda ${RUN}`);
    expect((await patchTender(app, owner, id, { status: "SUBMITTED" })).outcome).toBe("OK");
    expect((await patchTender(app, owner, id, { status: "EVALUATION" })).outcome).toBe("OK");
    const before = await admin.query<{
      status: string; submitted_at: string | null; updated_at: string;
    }>(
      `SELECT status, submitted_at::text, updated_at::text FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );

    expect(await patchTender(app, owner, id, { status: "WON" })).toMatchObject({
      outcome: "CONFLICT",
      code: "TENDER_OUTCOME_REASON_REQUIRED",
    });
    const row = await admin.query<{
      status: string; submitted_at: string | null; updated_at: string;
    }>(
      `SELECT status, submitted_at::text, updated_at::text FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    expect(row.rows[0]).toEqual(before.rows[0]);
    const audit = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.audit_events
        WHERE company_id = $1 AND entity_id = $2 AND action = 'tender.status_changed'
          AND metadata->>'to' = 'WON'`,
      [companyA, id],
    );
    expect(audit.rows[0]?.n).toBe(0);
  });

  it("ishod koji se ne slaže sa ciljnim statusom ne mijenja tender", async () => {
    const id = await tenderInPreparation(`Neslaganje ishoda ${RUN}`);
    expect((await patchTender(app, owner, id, { status: "SUBMITTED" })).outcome).toBe("OK");
    expect((await patchTender(app, owner, id, { status: "EVALUATION" })).outcome).toBe("OK");
    expect(await putTenderOutcome(app, owner, id, { result: "LOST", lostReason: "PRICE" }))
      .toMatchObject({ outcome: "OK" });
    const before = await admin.query<{ status: string; updated_at: string }>(
      `SELECT status, updated_at::text FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );

    expect(await patchTender(app, owner, id, { status: "WON" })).toMatchObject({
      outcome: "CONFLICT",
      code: "TENDER_OUTCOME_REASON_REQUIRED",
    });
    const state = await admin.query<{ status: string; updated_at: string; result: string }>(
      `SELECT t.status, t.updated_at::text, o.result FROM public.tenders t JOIN public.tender_outcomes o
         ON o.company_id = t.company_id AND o.tender_id = t.id
        WHERE t.company_id = $1 AND t.id = $2`,
      [companyA, id],
    );
    expect(state.rows[0]).toEqual({ status: "EVALUATION", updated_at: before.rows[0]?.updated_at, result: "LOST" });
    const wonAudit = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.audit_events
        WHERE company_id = $1 AND entity_id = $2 AND action = 'tender.status_changed'
          AND metadata->>'to' = 'WON'`,
      [companyA, id],
    );
    expect(wonAudit.rows[0]?.n).toBe(0);
  });

  it("priprema bez odluke o učešću je TENDER_DECISION_REQUIRED", async () => {
    const id = await newTenderId(app, owner, partnerA, `Bez odluke ${RUN}`);
    await patchTender(app, owner, id, { status: "GO_NO_GO" });
    expect(await patchTender(app, owner, id, { status: "PREPARATION", deadlineAt: "2027-01-15T12:00:00.000Z" }))
      .toMatchObject({ outcome: "CONFLICT", code: "TENDER_DECISION_REQUIRED" });
  });

  it("negativan iznos ne pravi tender", async () => {
    const before = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.tenders WHERE company_id = $1`,
      [companyA],
    );
    const denied = await createTender(app, owner, {
      title: `Negativan ${RUN}`, partnerId: partnerA, submittedValueAmount: "-5.00", currencyCode: "BAM",
    });
    expect(denied.outcome).toBe("VALIDATION_FAILED");
    const after = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.tenders WHERE company_id = $1`,
      [companyA],
    );
    expect(after.rows[0]?.n).toBe(before.rows[0]?.n);
  });

  it("nepoznat partner se odbija", async () => {
    const denied = await createTender(app, owner, {
      title: `Tuđi ${RUN}`, partnerId: "ptr_nepostoji", submittedValueAmount: "1.00", currencyCode: "BAM",
    });
    expect(denied.outcome).toBe("VALIDATION_FAILED");
  });

  it("ACCOUNTANT i WORKER ne smiju manage", async () => {
    const id = await newTenderId(app, owner, partnerA, `Prava ${RUN}`);
    // Obje role bez `tenders.manage` dobijaju istu grešku — nema djelimičnog prava.
    expect((await patchTender(app, accountant, id, { title: "Prepisano" })).outcome).toBe("FORBIDDEN");
    expect((await patchTender(app, world.worker, id, { title: "Prepisano" })).outcome).toBe("FORBIDDEN");
    const tender = await getTender(app, owner, id);
    expect(tender?.title).toBe(`Prava ${RUN}`);
  });

  it("firma B ne vidi niti mijenja tender firme A", async () => {
    const id = await newTenderId(app, owner, partnerA, `Tajna ${RUN}`);
    expect(await getTender(app, otherCompany, id)).toBeNull();
    expect(await patchTender(app, otherCompany, id, { title: "Neovlaštena izmjena" }))
      .toMatchObject({ outcome: "NOT_FOUND" });
    const rows = await admin.query<{ n: number; title: string }>(
      `SELECT count(*)::int AS n, max(title) AS title FROM public.tenders WHERE id = $1 AND company_id = $2`,
      [id, companyA],
    );
    expect(rows.rows[0]).toMatchObject({ n: 1, title: `Tajna ${RUN}` });
    const otherTenant = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.tenders WHERE id = $1 AND company_id = $2`,
      [id, companyB],
    );
    expect(otherTenant.rows[0]?.n).toBe(0);
    const audit = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.audit_events
        WHERE company_id = $1 AND entity_id = $2 AND action = 'tender.updated'`,
      [companyA, id],
    );
    expect(audit.rows[0]?.n).toBe(0);
  });
});
