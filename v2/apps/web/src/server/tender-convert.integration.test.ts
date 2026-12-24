import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { updatePartner } from "./partner-service";
import { registerTenderAttachment } from "./tender-attachment-service";
import { convertTenderToProject } from "./tender-convert";
import { createTenderBoqItem, createTenderPriceRevision } from "./tender-pricing";
import { createTenderWorld, newTenderId, walkToWon } from "./tender-lifecycle-fixtures";

const appUrl = process.env.DATABASE_URL;
const adminUrl = process.env.DATABASE_ADMIN_URL;
const describeDb = appUrl && adminUrl ? describe : describe.skip;

describeDb("F7 tender convert (PostgreSQL)", () => {
  const world = createTenderWorld();
  const { owner, accountant, partnerA, companyA } = world;
  const RUN = world.run;
  const app = new Pool({ connectionString: appUrl, max: 4 });
  const admin = new Pool({ connectionString: adminUrl, max: 2 });

  beforeAll(() => world.seed(admin));
  afterAll(async () => {
    await world.teardown(admin);
    await app.end();
    await admin.end();
  });

  async function wonTender(title: string): Promise<string> {
    const id = await newTenderId(app, owner, partnerA, title);
    const walk = await walkToWon(app, owner, id);
    expect(walk).toMatchObject({ ok: true });
    return id;
  }

  it("WON convert upisuje jedan projekat i converted_project_id", async () => {
    const id = await wonTender(`Konverzija ${RUN}`);
    const converted = await convertTenderToProject(app, owner, id);
    expect(converted.outcome).toBe("OK");
    const projectId = converted.outcome === "OK" ? converted.projectId : "";
    const tender = await admin.query<{ converted_project_id: string; name: string }>(
      `SELECT t.converted_project_id, p.name FROM public.tenders t
         JOIN public.projects p ON p.id = t.converted_project_id WHERE t.id = $1`,
      [id],
    );
    expect(tender.rows[0]?.converted_project_id).toBe(projectId);
    expect(tender.rows[0]?.name).toBe(`Konverzija ${RUN}`);
    const audit = await admin.query(
      `SELECT action FROM public.audit_events WHERE company_id = $1 AND entity_id = $2 AND action = 'tender.converted'`,
      [companyA, id],
    );
    expect(audit.rowCount).toBe(1);
  });

  it("prenosi zadnju odobrenu vrijednost i BOQ cijenu bez troška; retry ne duplira projekat", async () => {
    const id = await newTenderId(app, owner, partnerA, `P6 vrijednost ${RUN}`);
    expect(await createTenderBoqItem(app, owner, id, {
      code: "COST-01",
      description: "Stavka sa internim troškom",
      unit: "m3",
      quantity: "10",
      unitCostAmount: "100.00",
      unitPriceAmount: "125.00",
    })).toMatchObject({ outcome: "OK" });
    expect(await walkToWon(app, owner, id)).toMatchObject({ ok: true });

    // Nova, veća od 5% promjena postaje current, ali čeka odobrenje; konverzija i dalje
    // mora koristiti zadnju odobrenu ponudu (revizija 1), nikad pending reviziju 2.
    expect(await createTenderPriceRevision(app, owner, id, {
      markupPct: "20", riskReservePct: "0", discountPct: "20", reason: "Čeka odobrenje",
    })).toMatchObject({ outcome: "OK", revision: 2, needsApproval: true, offeredValueAmount: "960.00" });

    const converted = await convertTenderToProject(app, owner, id);
    expect(converted).toMatchObject({ outcome: "OK", summary: { boqItems: 1, phases: 1 } });
    if (converted.outcome !== "OK") return;
    const project = await admin.query<{
      contract_value_cents: string; currency_code: string;
    }>(
      `SELECT contract_value_cents::text, currency_code FROM public.projects
        WHERE company_id = $1 AND id = $2`,
      [companyA, converted.projectId],
    );
    expect(project.rows[0]).toEqual({ contract_value_cents: "120000", currency_code: "BAM" });

    const phases = await admin.query<{ code: string; name: string; weight: number }>(
      `SELECT code, name, weight FROM public.project_phases
        WHERE company_id = $1 AND project_id = $2 ORDER BY sort_order`,
      [companyA, converted.projectId],
    );
    expect(phases.rows).toEqual([{ code: "IZV", name: "Izvođenje", weight: 1 }]);

    const boq = await admin.query<{
      code: string; quantity_planned: string; unit_price_cents: string; has_unit_cost: boolean;
    }>(
      `SELECT code, quantity_planned::text, unit_price_cents::text,
              to_jsonb(pbi) ? 'unit_cost_cents' AS has_unit_cost
         FROM public.project_boq_items pbi WHERE company_id = $1 AND project_id = $2`,
      [companyA, converted.projectId],
    );
    expect(boq.rows).toEqual([{
      code: "COST-01", quantity_planned: "10.000", unit_price_cents: "12500", has_unit_cost: false,
    }]);

    const beforeRetry = await admin.query<{ projects: number; boq: number; phases: number }>(
      `SELECT
         (SELECT count(*)::int FROM public.projects WHERE company_id = $1 AND id = $2) AS projects,
         (SELECT count(*)::int FROM public.project_boq_items WHERE company_id = $1 AND project_id = $2) AS boq,
         (SELECT count(*)::int FROM public.project_phases WHERE company_id = $1 AND project_id = $2) AS phases`,
      [companyA, converted.projectId],
    );
    expect(await convertTenderToProject(app, owner, id)).toMatchObject({
      outcome: "CONFLICT", code: "ALREADY_CONVERTED",
    });
    const afterRetry = await admin.query<{ projects: number; boq: number; phases: number }>(
      `SELECT
         (SELECT count(*)::int FROM public.projects WHERE company_id = $1 AND id = $2) AS projects,
         (SELECT count(*)::int FROM public.project_boq_items WHERE company_id = $1 AND project_id = $2) AS boq,
         (SELECT count(*)::int FROM public.project_phases WHERE company_id = $1 AND project_id = $2) AS phases`,
      [companyA, converted.projectId],
    );
    expect(afterRetry.rows[0]).toEqual(beforeRetry.rows[0]);
    const audit = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.audit_events
        WHERE company_id = $1 AND entity_id = $2 AND action = 'tender.converted'`,
      [companyA, id],
    );
    expect(audit.rows[0]?.n).toBe(1);
  });

  it("drugi convert je ALREADY_CONVERTED i ne pravi drugi projekat", async () => {
    const row = await admin.query<{ id: string }>(
      `SELECT id FROM public.tenders WHERE company_id = $1 AND converted_project_id IS NOT NULL LIMIT 1`,
      [companyA],
    );
    const before = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.projects WHERE company_id = $1`,
      [companyA],
    );
    expect(await convertTenderToProject(app, owner, row.rows[0]!.id)).toMatchObject({
      outcome: "CONFLICT",
      code: "ALREADY_CONVERTED",
    });
    const after = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.projects WHERE company_id = $1`,
      [companyA],
    );
    expect(after.rows[0]?.n).toBe(before.rows[0]?.n);
  });

  it("convert iz OPPORTUNITY je TENDER_INVALID_STATUS", async () => {
    const id = await newTenderId(app, owner, partnerA, `Rano ${RUN}`);
    expect(await convertTenderToProject(app, owner, id)).toMatchObject({
      outcome: "CONFLICT",
      code: "TENDER_INVALID_STATUS",
    });
    const linked = await admin.query(`SELECT converted_project_id FROM public.tenders WHERE id = $1`, [id]);
    expect(linked.rows[0]?.converted_project_id).toBeNull();
  });

  it("ACCOUNTANT ne smije convert", async () => {
    const id = await newTenderId(app, owner, partnerA, `Čita ${RUN}`);
    expect((await convertTenderToProject(app, accountant, id)).outcome).toBe("FORBIDDEN");
  });

  it("prilog bez skladišta ne upisuje red", async () => {
    const id = await newTenderId(app, owner, partnerA, `Prilog ${RUN}`);
    const registered = await registerTenderAttachment(app, owner, id, {
      fileName: "dok.pdf",
      sizeBytes: 100,
      sha256: "a".repeat(64),
      head: Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]),
    });
    expect(registered).toMatchObject({ code: "CONFLICT" });
    const rows = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.attachments WHERE entity_type = 'TENDER' AND entity_id = $1`,
      [id],
    );
    expect(rows.rows[0]?.n).toBe(0);
  });

  it("convert ne prebacuje prilog na projekat", async () => {
    const id = await wonTender(`Ostaje ${RUN}`);
    await admin.query(
      `INSERT INTO public.attachments
         (id, company_id, entity_type, entity_id, object_key, file_name, content_type, size_bytes, sha256,
          status, uploaded_at)
       VALUES ($1, $2, 'TENDER', $3, $4, 'dok.pdf', 'application/pdf', 10, $5, 'ready', clock_timestamp())`,
      [`tat_${RUN}`, companyA, id, `key/${RUN}`, "b".repeat(64)],
    );
    expect((await convertTenderToProject(app, owner, id)).outcome).toBe("OK");
    const still = await admin.query<{ entity_id: string }>(
      `SELECT entity_id FROM public.attachments WHERE id = $1`,
      [`tat_${RUN}`],
    );
    // Prilog ostaje na tenderu; na projektu nastaje NOVA veza na isti `object_key` (§1.6/22.5).
    expect(still.rows[0]?.entity_id).toBe(id);
    const linked = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.attachments
        WHERE entity_type = 'PROJECT' AND company_id = $1 AND object_key = $2`,
      [companyA, `key/${RUN}`],
    );
    expect(linked.rows[0]?.n).toBe(1);
  });

  it("obaveza na tenderu ima jedan opseg; dva opsega padaju", async () => {
    const tender = await admin.query<{ id: string }>(
      `SELECT id FROM public.tenders WHERE company_id = $1 LIMIT 1`,
      [companyA],
    );
    const project = await admin.query<{ id: string }>(
      `SELECT id FROM public.projects WHERE company_id = $1 LIMIT 1`,
      [companyA],
    );
    const typeId = `${companyA}_obt_tender_docs`;
    await admin.query(
      // Trajna obaveza (bez roka) mora imati datum provjere — F2 pravilo.
      `INSERT INTO public.obligations (id, company_id, type_id, tender_id, review_at)
       VALUES ($1, $2, $3, $4, '2027-06-01')`,
      [`ob_${RUN}`, companyA, typeId, tender.rows[0]!.id],
    );
    const saved = await admin.query(`SELECT tender_id FROM public.obligations WHERE id = $1`, [`ob_${RUN}`]);
    expect(saved.rows[0]?.tender_id).toBe(tender.rows[0]!.id);
    await expect(admin.query(
      `INSERT INTO public.obligations (id, company_id, type_id, tender_id, project_id, review_at)
       VALUES ($1, $2, $3, $4, $5, '2027-06-01')`,
      [`ob_bad_${RUN}`, companyA, typeId, tender.rows[0]!.id, project.rows[0]!.id],
    )).rejects.toThrow(/obligations_one_scope/);
  });

  it("deaktiviran partner ne može na novi tender", async () => {
    expect((await updatePartner(app, owner, partnerA, { active: false })).outcome).toBe("OK");
    const denied = await (async () => {
      try {
        return await newTenderId(app, owner, partnerA, `Mrtav ${RUN}`);
      } catch {
        return null;
      }
    })();
    expect(denied).toBeNull();
    const active = await admin.query<{ active: boolean }>(
      `SELECT active FROM public.partners WHERE id = $1`,
      [partnerA],
    );
    expect(active.rows[0]?.active).toBe(false);
  });
});
