import type { Pool, PoolClient } from "pg";
import { describe, expect, it, vi } from "vitest";

const deps = vi.hoisted(() => ({ createManualTenderPriceRevision: vi.fn() }));
vi.mock("./tender-pricing", () => ({ createManualTenderPriceRevision: deps.createManualTenderPriceRevision }));

import { getTender, patchTender, type TenderActor } from "./tender-service";

type QueryCall = { sql: string; params: unknown[] };

type TenderState = {
  status: string;
  title: string;
  deadline_at: string | null;
  participate: boolean | null;
  decided_by: string | null;
  submitted_value_cents: string;
  currency_code: string;
  current_revision: number;
};

function tenderPool(initial: Partial<TenderState> = {}, approvedRevision?: number) {
  const calls: QueryCall[] = [];
  const state: TenderState = {
    status: "PREPARATION",
    title: "Tender prije predaje",
    deadline_at: "2027-01-15T12:00:00.000Z",
    participate: true,
    decided_by: "usr_owner",
    submitted_value_cents: "100000",
    currency_code: "BAM",
    current_revision: 0,
    ...initial,
  };
  let savepointSnapshot: TenderState | null = null;
  const client = {
    async query(sql: string, params: unknown[] = []) {
      calls.push({ sql, params });
      if (sql === "SAVEPOINT tender_patch") savepointSnapshot = { ...state };
      if (sql === "ROLLBACK TO SAVEPOINT tender_patch" && savepointSnapshot) {
        Object.assign(state, savepointSnapshot);
      }
      if (sql.includes("UPDATE public.tenders SET") && sql.includes("title = COALESCE")) {
        if (params[2] != null) state.title = String(params[2]);
        return { rows: [], rowCount: 1 };
      }
      if (sql.includes("FROM public.tenders") && sql.includes("FOR UPDATE")) {
        return {
          rows: [{
            status: state.status,
            submitted_value_cents: state.submitted_value_cents,
            currency_code: state.currency_code,
            current_revision: state.current_revision,
          }],
          rowCount: 1,
        };
      }
      if (sql.includes("SELECT deadline_at, participate, decided_by")) {
        return {
          rows: [{
            deadline_at: state.deadline_at,
            participate: state.participate,
            decided_by: state.decided_by,
            current_revision: state.current_revision,
            submitted_value_cents: state.submitted_value_cents,
            currency_code: state.currency_code,
          }],
          rowCount: 1,
        };
      }
      if (sql.includes("SELECT code, label, required, status, note")) return { rows: [], rowCount: 0 };
      if (sql.includes("FROM public.tender_price_revisions") && sql.includes("approved_at IS NOT NULL")) {
        const matches = approvedRevision === Number(params[2]) &&
          state.submitted_value_cents === String(params[3]) && state.currency_code === String(params[4]);
        return { rows: matches ? [{ ok: 1 }] : [], rowCount: matches ? 1 : 0 };
      }
      if (sql.includes("UPDATE public.tenders SET\n       status =")) {
        state.status = String(params[2]);
        return { rows: [], rowCount: 1 };
      }
      if (sql.includes("INSERT INTO audit_events")) return { rows: [], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    },
    release() {},
  };
  const connect = vi.fn(async () => client as unknown as PoolClient);
  return {
    pool: { connect } as unknown as Pool,
    calls,
    state,
    client,
    connect,
  };
}

const owner: TenderActor = {
  userId: "usr_owner",
  companyId: "cmp_test",
  roles: ["OWNER"],
  scope: "COMPANY",
  projectIds: null,
};
const projectManager: TenderActor = {
  ...owner,
  userId: "usr_pm",
  roles: ["PROJECT_MANAGER"],
};

describe("M08 SUBMITTED approval guard", () => {
  it.each(["ADMIN", "PROJECT_MANAGER"] as const)("allows %s to manage tender fields", async (role) => {
    const { pool, connect } = tenderPool();
    const actor: TenderActor = { ...owner, userId: `usr_${role.toLowerCase()}`, roles: [role] };

    const result = await patchTender(pool, actor, "tnd_test", { title: "Izmijenjen" });

    expect(result).toMatchObject({ outcome: "OK" });
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it.each(["ACCOUNTANT", "SITE_SUPERVISOR", "WORKER", "DRIVER", "MACHINE_OPERATOR", "MECHANIC"] as const)(
    "denies %s before opening a database transaction",
    async (role) => {
      const { pool, connect } = tenderPool();
      const actor: TenderActor = { ...owner, roles: [role] };

      const result = await patchTender(pool, actor, "tnd_test", { title: "Zabranjen upis" });

      expect(result).toMatchObject({ outcome: "FORBIDDEN" });
      if (role !== "ACCOUNTANT") expect(await getTender(pool, actor, "tnd_test")).toBeNull();
      expect(connect).not.toHaveBeenCalled();
    },
  );

  it("rejects submission without an approved current_revision", async () => {
    const { pool, calls, state } = tenderPool({ current_revision: 0 });

    const result = await patchTender(pool, projectManager, "tnd_test", { status: "SUBMITTED" });

    expect(result).toMatchObject({ outcome: "CONFLICT", code: "TENDER_PRICE_APPROVAL_REQUIRED" });
    expect(state.status).toBe("PREPARATION");
    expect(calls.some(({ sql }) => sql.includes("UPDATE public.tenders SET\n       status ="))).toBe(false);
  });

  it("requires the approved revision to be current, not merely an older approval", async () => {
    const { pool, state } = tenderPool({ current_revision: 2 }, 1);

    const result = await patchTender(pool, projectManager, "tnd_test", { status: "SUBMITTED" });

    expect(result).toMatchObject({ outcome: "CONFLICT", code: "TENDER_PRICE_APPROVAL_REQUIRED" });
    expect(state.status).toBe("PREPARATION");
  });

  it("allows SUBMITTED when the exact current revision, value and currency are approved", async () => {
    const { pool, state } = tenderPool({ current_revision: 1 }, 1);

    const result = await patchTender(pool, projectManager, "tnd_test", { status: "SUBMITTED" });

    expect(result).toMatchObject({ outcome: "OK" });
    expect(state.status).toBe("SUBMITTED");
  });

  it("turns a changed manual price PATCH into a revision in the same transaction", async () => {
    deps.createManualTenderPriceRevision.mockReset().mockResolvedValue({
      outcome: "OK",
      revision: 2,
      needsApproval: true,
      offeredValueAmount: "1100.00",
    });
    const { pool, calls, client } = tenderPool({
      current_revision: 1,
      submitted_value_cents: "125000",
    });

    const result = await patchTender(pool, owner, "tnd_test", {
      submittedValueAmount: "1100.00",
      priceReason: "Ispravka ponude",
    });

    expect(result).toMatchObject({ outcome: "OK" });
    expect(deps.createManualTenderPriceRevision).toHaveBeenCalledWith(
      client,
      owner,
      "tnd_test",
      { offeredValueCents: "110000", reason: "Ispravka ponude" },
    );
    const tenderUpdate = calls.find(({ sql }) =>
      sql.includes("UPDATE public.tenders SET") && sql.includes("title = COALESCE"),
    );
    expect(tenderUpdate?.sql).not.toContain("submitted_value_cents");
    expect(tenderUpdate?.params).not.toContain("110000");
  });

  it("rolls back every PATCH field when the requested status transition is invalid", async () => {
    const { pool, calls, state } = tenderPool({ title: "Originalni naziv" });

    const result = await patchTender(pool, owner, "tnd_test", {
      title: "Ne smije ostati",
      status: "WON",
    });

    expect(result).toMatchObject({ outcome: "CONFLICT", code: "TENDER_INVALID_STATUS" });
    expect(state).toMatchObject({ status: "PREPARATION", title: "Originalni naziv" });
    expect(calls).toContainEqual({ sql: "ROLLBACK TO SAVEPOINT tender_patch", params: [] });
    expect(calls.some(({ sql, params }) =>
      sql.includes("INSERT INTO audit_events") && params[4] === "tender.updated",
    )).toBe(false);
  });
});
