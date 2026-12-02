import type { Pool, PoolClient } from "pg";
import { describe, expect, it } from "vitest";
import { listCostEntries } from "./cost-entry-service";
import { getBudget } from "./project-budget-service";
import { getBoq, getProfitability, listAmendments } from "./project-finance-service";

type QueryCall = { sql: string; params: unknown[] };

const scopedOwner = {
  userId: "user-owner",
  companyId: "company-1",
  roles: ["OWNER"] as const,
  scope: "PROJECTS" as const,
  projectIds: ["project-a"],
};

function fakePool() {
  const calls: QueryCall[] = [];
  const client = {
    async query(sql: string, params: unknown[] = []) {
      calls.push({ sql, params });
      const compact = sql.replace(/\s+/g, " ").trim();
      if (compact.includes("FROM public.projects") && compact.includes("SELECT id FROM")) {
        return { rows: [{ id: "project-b" }], rowCount: 1 };
      }
      if (compact.includes("FROM public.projects")) {
        return {
          rows: [{ id: "project-b", currency_code: "BAM", status: "ACTIVE", progress_source: "MANUAL" }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };
  return {
    pool: { connect: async () => client as unknown as PoolClient } as unknown as Pool,
    calls,
  };
}

describe("M06 čitanja — sesijski PROJECTS opseg", () => {
  it("odbija ledger filter van opsega prije čitanja finansijskih redova", async () => {
    const { pool, calls } = fakePool();
    const pm = {
      ...scopedOwner,
      roles: ["PROJECT_MANAGER"] as const,
    };

    const result = await listCostEntries(pool, pm, { projectId: "project-b" });

    expect(result).toMatchObject({ code: "FORBIDDEN" });
    expect(calls.some(({ sql }) => sql.includes("SELECT e.id"))).toBe(false);
  });

  it("odbija finansijska GET čitanja van opsega prije finansijskih podataka", async () => {
    const actions: Array<(pool: Pool) => Promise<unknown>> = [
      (pool) => getBudget(pool, scopedOwner, "project-b"),
      (pool) => getBoq(pool, scopedOwner, "project-b"),
      (pool) => listAmendments(pool, scopedOwner, "project-b"),
      (pool) => getProfitability(pool, scopedOwner, "project-b"),
    ];

    for (const action of actions) {
      const { pool, calls } = fakePool();
      const result = await action(pool);
      expect(result).toMatchObject({ code: "FORBIDDEN" });
      expect(calls.filter(({ sql }) => sql.includes("FROM public.projects"))).toHaveLength(1);
      expect(calls.some(({ sql }) => /FROM public\.(project_budget_lines|project_boq_items|project_amendments|cost_entries)/.test(sql))).toBe(false);
    }
  });
});
