import type { Pool, PoolClient } from "pg";
import { describe, expect, it } from "vitest";
import { createManualCost, reverseCost } from "./cost-entry-service";
import { reviseBudget } from "./project-budget-service";

type QueryCall = { sql: string; params: unknown[] };

function fakePool() {
  const calls: QueryCall[] = [];
  const client = {
    async query(sql: string, params: unknown[] = []) {
      calls.push({ sql, params });
      const compact = sql.replace(/\s+/g, " ").trim();
      if (compact.includes("FROM public.projects") && compact.includes("SELECT id, status FROM")) {
        return { rows: [{ id: "project-b", status: "ACTIVE" }], rowCount: 1 };
      }
      if (compact.includes("FROM public.projects") && compact.includes("SELECT currency_code FROM")) {
        return { rows: [{ currency_code: "BAM" }], rowCount: 1 };
      }
      if (compact.includes("FROM public.cost_entries") && compact.includes("SELECT project_id, source_type, source_id")) {
        return {
          rows: [{ project_id: "project-b", source_type: "FUEL_ENTRY", source_id: "fuel-b" }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };
  return { pool: { connect: async () => client as unknown as PoolClient } as unknown as Pool, calls };
}

const pm = {
  userId: "user-pm",
  companyId: "company-1",
  roles: ["PROJECT_MANAGER"] as const,
  scope: "PROJECTS" as const,
  projectIds: ["project-a"],
};

function writes(calls: QueryCall[]): string[] {
  return calls.map(({ sql }) => sql.trim()).filter((sql) => /^(INSERT|UPDATE|DELETE|MERGE)\b/i.test(sql));
}

describe("M06 finansijska pisanja — odbijanje bez nuspojava", () => {
  it("odbija novu reviziju budžeta van opsega prije zaključavanja ili INSERT-a", async () => {
    const { pool, calls } = fakePool();

    const result = await reviseBudget(pool, pm, "project-b", {
      lines: [{ categoryId: "category-1", amount: "10.00" }],
    });

    expect(result).toMatchObject({ code: "FORBIDDEN" });
    expect(calls.some(({ sql }) => sql.includes("FOR UPDATE"))).toBe(false);
    expect(writes(calls)).toEqual([]);
  });

  it("odbija ručni trošak van opsega prije lock-a ili zahtjeva", async () => {
    const { pool, calls } = fakePool();

    const result = await createManualCost(pool, pm, {
      clientGeneratedId: "m06-manual-cost-scope",
      projectId: "project-b",
      categoryId: "category-1",
      occurredOn: "2026-11-27",
      amount: "1.00",
    });

    expect(result).toMatchObject({ outcome: "FORBIDDEN" });
    expect(calls.some(({ sql }) => sql.includes("pg_advisory_xact_lock"))).toBe(false);
    expect(calls.some(({ sql }) => sql.includes("manual_cost_requests"))).toBe(false);
    expect(writes(calls)).toEqual([]);
  });

  it("odbija storno reda drugog projekta prije lock-a, novog reda, UPDATE-a ili audita", async () => {
    const { pool, calls } = fakePool();

    const result = await reverseCost(pool, pm, "cost-b", { reason: "Pogrešan projektni opseg" });

    expect(result).toMatchObject({ outcome: "FORBIDDEN", code: "FORBIDDEN" });
    expect(calls.some(({ sql }) => sql.includes("pg_advisory_xact_lock"))).toBe(false);
    expect(writes(calls)).toEqual([]);
  });
});
