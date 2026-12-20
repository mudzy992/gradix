import type { PoolClient } from "pg";
import { describe, expect, it } from "vitest";
import * as tenderPricing from "./tender-pricing";
import type { TenderActor } from "./tender-service";

type ManualRevisionResult = {
  outcome: "OK" | "FORBIDDEN" | "VALIDATION_FAILED" | "CONFLICT" | "NOT_FOUND";
  revision?: number;
  needsApproval?: boolean;
  offeredValueAmount?: string;
  code?: string;
  message?: string;
};
type ManualRevision = (
  client: PoolClient,
  actor: TenderActor,
  tenderId: string,
  input: { offeredValueCents: string; reason: string },
) => Promise<ManualRevisionResult>;
const createManualTenderPriceRevision = (
  tenderPricing as unknown as { createManualTenderPriceRevision?: ManualRevision }
).createManualTenderPriceRevision as ManualRevision;

type Call = { sql: string; params: unknown[] };

function pricingClient(options: { previousOffer: string; minMarkupPct: string; tenderStatus?: string }) {
  const calls: Call[] = [];
  const client = {
    async query(sql: string, params: unknown[] = []) {
      calls.push({ sql, params });
      if (sql.includes("SELECT status, currency_code FROM public.tenders") && sql.includes("FOR UPDATE")) {
        return { rows: [{ status: options.tenderStatus ?? "OPPORTUNITY", currency_code: "BAM" }], rowCount: 1 };
      }
      if (sql.includes("FROM public.tender_boq_items")) {
        return { rows: [{ quantity: "10.000", unit_cost_cents: "10000" }], rowCount: 1 };
      }
      if (sql.includes("FROM public.tender_resources")) return { rows: [], rowCount: 0 };
      if (sql.includes("SELECT min_markup_pct::text FROM public.companies")) {
        return { rows: [{ min_markup_pct: options.minMarkupPct }], rowCount: 1 };
      }
      if (sql.includes("SELECT markup_pct::text, risk_reserve_pct::text, discount_pct::text")) {
        return { rows: [{ markup_pct: "20.00", risk_reserve_pct: "0.00", discount_pct: "0.00" }], rowCount: 1 };
      }
      if (sql.includes("SELECT markup_pct::text FROM public.tenders")) {
        return { rows: [{ markup_pct: "20.00" }], rowCount: 1 };
      }
      if (sql.includes("SELECT offered_value_cents FROM public.tender_price_revisions")) {
        return { rows: [{ offered_value_cents: options.previousOffer }], rowCount: 1 };
      }
      if (sql.includes("COALESCE(MAX(revision), 0)")) return { rows: [{ n: "1" }], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    },
  };
  return { client: client as unknown as PoolClient, calls };
}

const pm: TenderActor = {
  userId: "usr_pm",
  companyId: "cmp_test",
  roles: ["PROJECT_MANAGER"],
  scope: "COMPANY",
  projectIds: null,
};

describe("M08 manual tender price revision", () => {
  it("uses the manual offer's implied markup and sends a change over 5% for approval", async () => {
    const { client, calls } = pricingClient({ previousOffer: "120000", minMarkupPct: "0.00" });

    const result = await createManualTenderPriceRevision(client, pm, "tnd_test", {
      offeredValueCents: "105000",
      reason: "Ručno usklađenje",
    });

    expect(result).toMatchObject({
      outcome: "OK",
      revision: 2,
      needsApproval: true,
      offeredValueAmount: "1050.00",
    });
    const insert = calls.find(({ sql }) => sql.includes("INSERT INTO public.tender_price_revisions"));
    expect(insert?.params).toMatchObject({ 4: "100000", 5: "5.00", 6: "105000", 8: "Ručno usklađenje", 9: null, 10: null });
    const update = calls.find(({ sql }) => sql.includes("UPDATE public.tenders SET current_revision"));
    expect(update?.params).toMatchObject({ 2: 2, 3: "5.00", 4: "105000" });
  });

  it("does not apply a pending manual revision to an already submitted tender", async () => {
    const { client, calls } = pricingClient({
      previousOffer: "120000",
      minMarkupPct: "0.00",
      tenderStatus: "SUBMITTED",
    });

    const result = await createManualTenderPriceRevision(client, pm, "tnd_test", {
      offeredValueCents: "105000",
      reason: "Promjena nakon predaje",
    });

    expect(result).toMatchObject({ outcome: "CONFLICT", code: "TENDER_PRICE_APPROVAL_REQUIRED" });
    expect(calls.some(({ sql }) => sql.includes("INSERT INTO public.tender_price_revisions"))).toBe(false);
    expect(calls.some(({ sql }) => sql.includes("UPDATE public.tenders SET current_revision"))).toBe(false);
  });

  it("rejects an implied markup above the revision-table limit before insertion", async () => {
    const { client, calls } = pricingClient({ previousOffer: "120000", minMarkupPct: "0.00" });

    const result = await createManualTenderPriceRevision(client, pm, "tnd_test", {
      offeredValueCents: "1101000",
      reason: "Previsoka ručna cijena",
    });

    expect(result).toMatchObject({ outcome: "VALIDATION_FAILED" });
    expect(calls.some(({ sql }) => sql.includes("INSERT INTO public.tender_price_revisions"))).toBe(false);
  });

  it("requires approval below the tenant minimum even when price change is under 5%", async () => {
    const { client, calls } = pricingClient({ previousOffer: "110000", minMarkupPct: "10.00" });

    const result = await createManualTenderPriceRevision(client, pm, "tnd_test", {
      offeredValueCents: "109900",
      reason: "Ispod minimalnog markup-a",
    });

    expect(result).toMatchObject({ outcome: "OK", needsApproval: true, revision: 2 });
    const insert = calls.find(({ sql }) => sql.includes("INSERT INTO public.tender_price_revisions"));
    expect(insert?.params).toMatchObject({ 5: "9.90", 6: "109900", 9: null, 10: null });
  });
});
