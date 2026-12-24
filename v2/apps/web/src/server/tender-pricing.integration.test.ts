import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listTenderChecklist, patchTenderChecklistItem, seedTenderChecklist } from "./tender-checklist-service";
import { tenderPerformance } from "./tender-outcome-service";
import {
  approveTenderPriceRevision,
  calculateTenderOffer,
  createTenderBoqItem,
  createTenderPriceRevision,
  listTenderPriceRevisions,
  listTenderBoq,
} from "./tender-pricing";
import { getTender, patchTender } from "./tender-service";
import { createTenderWorld, newTenderId, walkToWon } from "./tender-lifecycle-fixtures";

const appUrl = process.env.DATABASE_URL;
const adminUrl = process.env.DATABASE_ADMIN_URL;
const describeDb = appUrl && adminUrl ? describe : describe.skip;

/**
 * Kalkulacija, revizije, kontrolna lista i uspješnost (spec 08 §1.3–1.5, §1.7).
 *
 * Ovdje se provjeravaju dva pravila koja se lako „izgube“ u kodu: prag odobrenja (>5 % ili
 * marža ispod minimuma firme) i to da ACCOUNTANT ne dobija kalkulaciju — ni brojeve, ni tab.
 */
describeDb("F7 tender pricing and outcome (PostgreSQL)", () => {
  const world = createTenderWorld();
  const { owner, accountant, partnerA, companyA } = world;
  const RUN = world.run;
  const app = new Pool({ connectionString: appUrl, max: 4 });
  const admin = new Pool({ connectionString: adminUrl, max: 2 });

  beforeAll(async () => {
    await world.seed(admin);
    await admin.query(
      `INSERT INTO public.tender_checklist_templates
         (id, company_id, code, label, required, sort_order, created_by, updated_by)
       VALUES ($1, $2, 'BID_BOND', 'Ponudbena garancija', true, 10, $3, $3)`,
      [`tct_${RUN}`, companyA, owner.userId],
    );
  });
  afterAll(async () => {
    await world.teardown(admin);
    await app.end();
    await admin.end();
  });

  async function tenderWithBoq(title: string): Promise<string> {
    const id = await newTenderId(app, owner, partnerA, title);
    const item = await createTenderBoqItem(app, owner, id, {
      code: "01",
      description: "Beton C25/30",
      unit: "m3",
      quantity: "10",
      unitCostAmount: "100.00",
    });
    expect(item.outcome).toBe("OK");
    return id;
  }

  it("kalkulacija sabira predmjer i daje maržu", async () => {
    const id = await tenderWithBoq(`Kalkulacija ${RUN}`);
    const calculated = await calculateTenderOffer(app, owner, id);
    expect(calculated).toMatchObject({ outcome: "OK" });
    if (calculated.outcome !== "OK") return;
    // 10 m3 × 100 = 1000 direktnih troškova.
    expect(calculated.calculation.directCostAmount).toBe("1000.00");
  });

  it("ACCOUNTANT ne dobija kalkulaciju (FORBIDDEN)", async () => {
    const id = await tenderWithBoq(`Tuđa marža ${RUN}`);
    expect((await calculateTenderOffer(app, accountant, id)).outcome).toBe("FORBIDDEN");
  });

  it("ACCOUNTANT ne dobija BOQ troškove, OWNER ih i dalje vidi", async () => {
    const id = await tenderWithBoq(`BOQ pristup ${RUN}`);
    const denied = await listTenderBoq(app, accountant, id);
    expect(denied).toMatchObject({ code: "FORBIDDEN" });
    expect(Array.isArray(denied)).toBe(false);

    const allowed = await listTenderBoq(app, owner, id);
    expect(Array.isArray(allowed)).toBe(true);
    if (Array.isArray(allowed)) {
      expect(allowed[0]).toMatchObject({ unitCostAmount: "100.00", totalCostAmount: "1000.00" });
    }
  });

  it("prva revizija ne traži odobrenje, veliki popust traži", async () => {
    const id = await tenderWithBoq(`Prag ${RUN}`);
    const first = await createTenderPriceRevision(app, owner, id, {
      markupPct: "20", riskReservePct: "5", discountPct: "0", reason: "Početna",
    });
    expect(first).toMatchObject({ outcome: "OK", needsApproval: false });
    const second = await createTenderPriceRevision(app, owner, id, {
      markupPct: "20", riskReservePct: "5", discountPct: "20", reason: "Agresivno",
    });
    expect(second).toMatchObject({ outcome: "OK", needsApproval: true });
    const revisions = await listTenderPriceRevisions(app, owner, id);
    expect(Array.isArray(revisions) && revisions.length).toBe(2);
  });

  it("ne dozvoljava da pending revizija postane aktuelna nakon predaje", async () => {
    const id = await tenderWithBoq(`Pending nakon predaje ${RUN}`);
    expect(await createTenderPriceRevision(app, owner, id, {
      markupPct: "20", riskReservePct: "0", discountPct: "0", reason: "Odobrena ponuda",
    })).toMatchObject({ outcome: "OK", needsApproval: false, revision: 1 });
    await admin.query(
      `UPDATE public.tenders SET status = 'SUBMITTED' WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );

    expect(await createTenderPriceRevision(app, owner, id, {
      markupPct: "20", riskReservePct: "0", discountPct: "20", reason: "Promjena nakon predaje",
    })).toMatchObject({ outcome: "CONFLICT", code: "TENDER_PRICE_APPROVAL_REQUIRED" });
    const tender = await admin.query<{
      status: string; current_revision: number; submitted_value_cents: string;
    }>(
      `SELECT status, current_revision, submitted_value_cents::text
         FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    expect(tender.rows[0]).toEqual({ status: "SUBMITTED", current_revision: 1, submitted_value_cents: "120000" });
    const revisions = await listTenderPriceRevisions(app, owner, id);
    expect(Array.isArray(revisions) && revisions.map((revision) => revision.revision)).toEqual([1]);
  });

  it("ručni PATCH postaje revizija, zadržava odobrenu prethodnu cijenu i traži OWNER odobrenje", async () => {
    const id = await tenderWithBoq(`Ručna revizija ${RUN}`);
    const initial = await createTenderPriceRevision(app, owner, id, {
      markupPct: "20", riskReservePct: "0", discountPct: "0", reason: "Početna ponuda",
    });
    expect(initial).toMatchObject({ outcome: "OK", needsApproval: false, offeredValueAmount: "1200.00" });

    const pm = { ...owner, roles: ["PROJECT_MANAGER"] as const };
    expect(await patchTender(app, pm, id, {
      submittedValueAmount: "1050.00",
      priceReason: "Usklađenje nakon provjere",
    })).toMatchObject({ outcome: "OK" });
    const saved = await admin.query<{
      current_revision: number; submitted_value_cents: string; price_source: string;
    }>(
      `SELECT current_revision, submitted_value_cents::text, price_source
         FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    expect(saved.rows[0]).toEqual({ current_revision: 2, submitted_value_cents: "105000", price_source: "MANUAL" });

    const revisions = await listTenderPriceRevisions(app, owner, id);
    expect(Array.isArray(revisions)).toBe(true);
    if (Array.isArray(revisions)) {
      expect(revisions).toHaveLength(2);
      expect(revisions.find((revision) => revision.revision === 1)).toMatchObject({
        offeredValueAmount: "1200.00",
        reason: "Početna ponuda",
        approvedAt: expect.any(String),
      });
      expect(revisions.find((revision) => revision.revision === 2)).toMatchObject({
        offeredValueAmount: "1050.00",
        directCostAmount: "1000.00",
        markupPct: "5.00",
        reason: "Usklađenje nakon provjere",
        approvedAt: null,
      });
    }
    expect((await approveTenderPriceRevision(app, pm, id, 2)).outcome).toBe("FORBIDDEN");
    expect(await approveTenderPriceRevision(app, owner, id, 2)).toMatchObject({ outcome: "OK", revision: 2 });
    expect(await approveTenderPriceRevision(app, owner, id, 2)).toMatchObject({ outcome: "CONFLICT" });

    // Idempotentni ponovljeni PATCH iste vrijednosti ne pravi treću reviziju.
    expect(await patchTender(app, pm, id, {
      submittedValueAmount: "1050.00",
      priceReason: "Usklađenje nakon provjere",
    })).toMatchObject({ outcome: "OK" });
    const afterRetry = await listTenderPriceRevisions(app, owner, id);
    expect(Array.isArray(afterRetry) && afterRetry.map((revision) => revision.revision)).toEqual([2, 1]);
  });

  it("nevažeći status rollback-uje manualnu reviziju, naslov i sve audite iz PATCH-a", async () => {
    const id = await tenderWithBoq(`Atomski manual PATCH ${RUN}`);
    expect(await createTenderPriceRevision(app, owner, id, {
      markupPct: "20", riskReservePct: "0", discountPct: "0", reason: "Početna cijena",
    })).toMatchObject({ outcome: "OK", needsApproval: false });
    const before = await admin.query<{
      title: string; status: string; submitted_value_cents: string; current_revision: number;
      price_source: string; updated_at: string;
    }>(
      `SELECT title, status, submitted_value_cents::text, current_revision, price_source, updated_at::text
         FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    const auditBefore = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.audit_events WHERE company_id = $1 AND entity_id = $2
        AND action IN ('tender.price_revised', 'tender.updated', 'tender.status_changed')`,
      [companyA, id],
    );

    expect(await patchTender(app, owner, id, {
      title: "Ne smije ostati spremljen",
      submittedValueAmount: "1000.00",
      priceReason: "Promjena cijene prije nevažećeg prelaza",
      status: "WON",
    })).toMatchObject({ outcome: "CONFLICT", code: "TENDER_INVALID_STATUS" });

    const after = await admin.query<{
      title: string; status: string; submitted_value_cents: string; current_revision: number;
      price_source: string; updated_at: string;
    }>(
      `SELECT title, status, submitted_value_cents::text, current_revision, price_source, updated_at::text
         FROM public.tenders WHERE company_id = $1 AND id = $2`,
      [companyA, id],
    );
    expect(after.rows[0]).toEqual(before.rows[0]);
    const revisions = await listTenderPriceRevisions(app, owner, id);
    expect(Array.isArray(revisions) && revisions.map((revision) => revision.revision)).toEqual([1]);
    const auditAfter = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.audit_events WHERE company_id = $1 AND entity_id = $2
        AND action IN ('tender.price_revised', 'tender.updated', 'tender.status_changed')`,
      [companyA, id],
    );
    expect(auditAfter.rows[0]?.n).toBe(auditBefore.rows[0]?.n);
  });

  it("ručna cijena ispod minimalnog markup-a traži odobrenje iako je promjena ispod 5%", async () => {
    const id = await tenderWithBoq(`Ručni minimum ${RUN}`);
    await admin.query(`UPDATE public.companies SET min_markup_pct = 10 WHERE id = $1`, [companyA]);
    try {
      expect(await createTenderPriceRevision(app, owner, id, {
        markupPct: "10", riskReservePct: "0", discountPct: "0", reason: "Tačno minimum",
      })).toMatchObject({ outcome: "OK", needsApproval: false, offeredValueAmount: "1100.00" });
      expect(await patchTender(app, owner, id, {
        submittedValueAmount: "1099.00",
        priceReason: "Ispod minimuma",
      })).toMatchObject({ outcome: "OK" });
      const revisions = await listTenderPriceRevisions(app, owner, id);
      expect(Array.isArray(revisions) && revisions[0]).toMatchObject({
        revision: 2,
        offeredValueAmount: "1099.00",
        markupPct: "9.90",
        approvedAt: null,
      });
    } finally {
      await admin.query(`UPDATE public.companies SET min_markup_pct = 0 WHERE id = $1`, [companyA]);
    }
  });

  it("revizija je append-only: UPDATE na odobrenoj reviziji pada", async () => {
    const id = await tenderWithBoq(`Imutabilno ${RUN}`);
    await createTenderPriceRevision(app, owner, id, {
      markupPct: "15", riskReservePct: "0", discountPct: "0", reason: "Prva",
    });
    await expect(
      admin.query(
        `UPDATE public.tender_price_revisions SET markup_pct = 99 WHERE company_id = $1 AND tender_id = $2`,
        [companyA, id],
      ),
    ).rejects.toThrow(/TENDER_PRICE_REVISION_IMMUTABLE/);
  });

  it("samo vlasnik odobrava reviziju", async () => {
    const id = await tenderWithBoq(`Odobrenje ${RUN}`);
    /* Prva revizija nema prethodnu vrijednost, pa prag promjene nema od čega da se mjeri —
       odobrenje se traži tek kad nova revizija odstupi od postojeće. */
    await createTenderPriceRevision(app, owner, id, {
      markupPct: "10", riskReservePct: "0", discountPct: "0", reason: "Osnova",
    });
    const created = await createTenderPriceRevision(app, owner, id, {
      markupPct: "10", riskReservePct: "0", discountPct: "12", reason: "Veliki popust",
    });
    expect(created).toMatchObject({ outcome: "OK", needsApproval: true });
    const revision = created.outcome === "OK" ? created.revision : 2;
    expect((await approveTenderPriceRevision(app, accountant, id, revision)).outcome).toBe("FORBIDDEN");
    expect((await approveTenderPriceRevision(app, owner, id, revision)).outcome).toBe("OK");
    expect(await approveTenderPriceRevision(app, owner, id, revision)).toMatchObject({ outcome: "CONFLICT" });
  });

  it("predaja odbija neodobreni current_revision i ne mijenja status ni audit", async () => {
    const id = await tenderWithBoq(`Neodobrena predaja ${RUN}`);
    expect(await createTenderPriceRevision(app, owner, id, {
      markupPct: "20", riskReservePct: "0", discountPct: "0", reason: "Odobrena osnova",
    })).toMatchObject({ outcome: "OK", needsApproval: false });
    const pending = await createTenderPriceRevision(app, owner, id, {
      markupPct: "20", riskReservePct: "0", discountPct: "20", reason: "Čeka odobrenje",
    });
    expect(pending).toMatchObject({ outcome: "OK", needsApproval: true });

    const walk = await walkToWon(app, owner, id, { leaveMissing: true });
    expect(walk).toMatchObject({ ok: false, code: "TENDER_CHECKLIST_INCOMPLETE" });
    const checklist = await listTenderChecklist(app, owner, id);
    if (!("items" in checklist)) throw new Error("checklist nije dostupna");
    for (const item of checklist.items) {
      if (item.guaranteeType) continue;
      await patchTenderChecklistItem(app, owner, id, item.id, {
        status: "NOT_APPLICABLE",
        note: "Nije primjenjivo na ovaj tender",
      });
    }

    expect(await patchTender(app, owner, id, { status: "SUBMITTED" })).toMatchObject({
      outcome: "CONFLICT",
      code: "TENDER_PRICE_APPROVAL_REQUIRED",
    });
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
    expect(row.rows[0]).toMatchObject({
      status: "PREPARATION",
      submitted_at: null,
      current_revision: 2,
      submitted_value_cents: "96000",
    });
    const submittedAudit = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.audit_events
        WHERE company_id = $1 AND entity_id = $2 AND action = 'tender.status_changed'
          AND metadata->>'to' = 'SUBMITTED'`,
      [companyA, id],
    );
    expect(submittedAudit.rows[0]?.n).toBe(0);
  });

  it("kontrolna lista blokira predaju dok stavke nijesu riješene", async () => {
    const id = await newTenderId(app, owner, partnerA, `Blokada ${RUN}`);
    const walk = await walkToWon(app, owner, id, { leaveMissing: true });
    expect(walk).toMatchObject({ ok: false, code: "TENDER_CHECKLIST_INCOMPLETE" });
    const listed = await listTenderChecklist(app, owner, id);
    expect("items" in listed && listed.blocking.length > 0).toBe(true);
    if ("items" in listed) {
      for (const item of listed.items) {
        if (item.guaranteeType) continue;
        await patchTenderChecklistItem(app, owner, id, item.id, {
          status: "NOT_APPLICABLE",
          note: "Nije primjenjivo na ovaj tender",
        });
      }
    }
    expect((await patchTender(app, owner, id, { status: "SUBMITTED" })).outcome).toBe("OK");
    expect((await getTender(app, owner, id))?.status).toBe("SUBMITTED");
  });

  it("seed kontrole liste je idempotentan", async () => {
    const id = await newTenderId(app, owner, partnerA, `Idempotent ${RUN}`);
    const client = await app.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT set_config('app.company_id', $1, true)", [companyA]);
      await seedTenderChecklist(client, owner, id);
      await seedTenderChecklist(client, owner, id);
      await client.query("COMMIT");
    } finally {
      client.release();
    }
    const rows = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.tender_checklist_items WHERE company_id = $1 AND tender_id = $2`,
      [companyA, id],
    );
    expect(rows.rows[0]?.n).toBe(1);
  });

  it("uspješnost broji dobijene i marže samo uz pravo cijene", async () => {
    const id = await tenderWithBoq(`Uspjeh ${RUN}`);
    expect(await walkToWon(app, owner, id)).toMatchObject({ ok: true });
    const withMargin = await tenderPerformance(app, owner, {});
    expect("totalCount" in withMargin && withMargin.wonCount).toBeGreaterThanOrEqual(1);
    const withoutMargin = await tenderPerformance(app, accountant, {});
    expect("totalCount" in withoutMargin && withoutMargin.avgMarginWonPct).toBeNull();
    const denied = await tenderPerformance(app, world.worker, {});
    expect("outcome" in denied).toBe(true);
  });
});
