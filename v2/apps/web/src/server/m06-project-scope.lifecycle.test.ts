import type { Pool, PoolClient } from "pg";
import { describe, expect, it } from "vitest";
import { addPhaseDependency, createPhase, listPhases, setPhaseProgress, updatePhase } from "./project-phase-service";
import { getBudget } from "./project-budget-service";
import {
  closeChecklistFor,
  closeProject,
  decideAmendment,
  getBoq,
  getProfitability,
  listAmendments,
  reopenProject,
  saveAmendment,
  saveBoqItem,
  setProgressSource,
} from "./project-finance-service";
import { companyId } from "@gradix/db";
import { updateProject } from "./project-service";

type QueryCall = { sql: string; params: unknown[] };

function writes(calls: QueryCall[]): string[] {
  return calls.map(({ sql }) => sql.trim()).filter((sql) => /^(INSERT|UPDATE|DELETE|MERGE)\b/i.test(sql));
}

function projectScopePool() {
  const calls: QueryCall[] = [];
  const client = {
    async query(sql: string, params: unknown[] = []) {
      calls.push({ sql, params });
      const compact = sql.replace(/\s+/g, " ").trim();
      if (compact.includes("FROM public.projects") && compact.includes("SELECT 1")) {
        return { rows: [{ id: "project-b" }], rowCount: 1 };
      }
      if (compact.includes("FROM companies") && compact.includes("AS today")) {
        return { rows: [{ today: "2026-11-27" }], rowCount: 1 };
      }
      if (compact.includes("FROM projects") && compact.includes("SELECT code, status")) {
        return { rows: [{ code: "PROJECT-B", status: "ACTIVE" }], rowCount: 1 };
      }
      if (compact.includes("FROM projects p") && compact.includes("SELECT p.id")) {
        return {
          rows: [{ id: "project-b", code: "PROJECT-B", name: "Promjena", status: "ACTIVE", is_active: true, created_at: "2026-11-27T00:00:00.000Z" }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };
  return { pool: { connect: async () => client as unknown as PoolClient } as unknown as Pool, calls };
}

function projectFinanceScopePool() {
  const calls: QueryCall[] = [];
  const client = {
    async query(sql: string, params: unknown[] = []) {
      calls.push({ sql, params });
      const compact = sql.replace(/\s+/g, " ").trim();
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
  return { pool: { connect: async () => client as unknown as PoolClient } as unknown as Pool, calls };
}

const scopedOwner = {
  userId: "user-owner",
  companyId: "company-1",
  roles: ["OWNER"],
  scope: "PROJECTS" as const,
  projectIds: ["project-a"],
};

describe("M06 životni ciklus — projektni scope prije nuspojava", () => {
  it("odbija izmjenu projekta izvan sesijskog PROJECTS opsega prije upisa ili audita", async () => {
    const { pool, calls } = projectScopePool();

    const project = await updateProject(pool, companyId("company-1"), scopedOwner, "project-b", { name: "Promjena" });

    expect(project).toMatchObject({ code: "FORBIDDEN" });
    expect(writes(calls)).toEqual([]);
  });

  it("odbija čitanje, izmjenu faza, zavisnosti i napretka van opsega prije upisa", async () => {
    const { pool, calls } = projectScopePool();
    const phases = await listPhases(pool, scopedOwner, "project-b");
    const createdPhase = await createPhase(pool, scopedOwner, "project-b", {
      code: "F1", name: "Faza", weight: 1,
    });
    const updatedPhase = await updatePhase(pool, scopedOwner, "project-b", { id: "phase-b", name: "Izmjena" });
    const dependency = await addPhaseDependency(pool, scopedOwner, "project-b", {
      phaseId: "phase-b", dependsOnPhaseId: "phase-a",
    });
    const progress = await setPhaseProgress(pool, scopedOwner, "project-b", [
      { id: "phase-b", progressPct: 10 },
    ]);

    for (const result of [phases, createdPhase, updatedPhase, dependency, progress]) {
      expect(result).toMatchObject({ code: "FORBIDDEN" });
    }
    expect(writes(calls)).toEqual([]);
    expect(calls.some(({ sql }) => sql.includes("project_phases") || sql.includes("phase_dependencies"))).toBe(false);
  });

  it("odbija finansijska čitanja i pisanja projekta prije finansijskih podataka ili upisa", async () => {
    const actions: Array<(pool: Pool) => Promise<unknown>> = [
      (pool) => getBudget(pool, scopedOwner, "project-b"),
      (pool) => getBoq(pool, scopedOwner, "project-b"),
      (pool) => listAmendments(pool, scopedOwner, "project-b"),
      (pool) => getProfitability(pool, scopedOwner, "project-b"),
      (pool) => saveBoqItem(pool, scopedOwner, "project-b", {
        code: "B1", description: "Stavka", unit: "kom", quantityPlanned: 1, unitPrice: "1.00",
      }),
      (pool) => setProgressSource(pool, scopedOwner, "project-b", "BOQ"),
      (pool) => saveAmendment(pool, scopedOwner, "project-b", {
        code: "A1", title: "Aneks", kind: "PRICE", amount: "1.00",
      }),
      (pool) => decideAmendment(pool, scopedOwner, "project-b", "amendment-b", "APPROVE", null),
      (pool) => closeChecklistFor(pool, scopedOwner, "project-b"),
    ];

    for (const action of actions) {
      const { pool, calls } = projectFinanceScopePool();
      const result = await action(pool);
      expect(result).toMatchObject({ code: "FORBIDDEN" });
      expect(calls.filter(({ sql }) => sql.includes("FROM public.projects"))).toHaveLength(1);
      expect(calls.some(({ sql }) => /FROM public\.(project_budget_lines|project_boq_items|project_amendments|cost_entries)/.test(sql))).toBe(false);
      expect(writes(calls)).toEqual([]);
    }
  });

  it("odbija zatvaranje van opsega prije zaključavanja projekta", async () => {
    const { pool, calls } = projectFinanceScopePool();
    const result = await closeProject(pool, scopedOwner, "project-b", null);
    expect(result).toMatchObject({ code: "FORBIDDEN" });
    expect(calls.some(({ sql }) => sql.includes("FOR UPDATE"))).toBe(false);
    expect(writes(calls)).toEqual([]);
  });

  it("odbija ponovno otvaranje van opsega prije zaključavanja projekta", async () => {
    const { pool, calls } = projectFinanceScopePool();
    const result = await reopenProject(pool, scopedOwner, "project-b", "Razlog od najmanje deset znakova");
    expect(result).toMatchObject({ code: "FORBIDDEN" });
    expect(calls.some(({ sql }) => sql.includes("FOR UPDATE"))).toBe(false);
    expect(writes(calls)).toEqual([]);
  });
});
