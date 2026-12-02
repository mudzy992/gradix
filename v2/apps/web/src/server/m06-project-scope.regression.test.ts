import type { Pool } from "pg";
import { describe, expect, it, vi } from "vitest";
import { createManualCost } from "./cost-entry-service";
import { can } from "./permissions";

describe("M06 regresija dozvola za troškove", () => {
  it("ACCOUNTANT zadržava čitanje, ali ne može pokrenuti ručno knjiženje", async () => {
    expect(can(["ACCOUNTANT"], "projects.costs.view")).toBe(true);
    expect(can(["ACCOUNTANT"], "projects.costs.book")).toBe(false);

    const connect = vi.fn();
    const pool = { connect } as unknown as Pool;
    const result = await createManualCost(
      pool,
      {
        userId: "accountant-1",
        companyId: "company-1",
        roles: ["ACCOUNTANT"],
        scope: "COMPANY",
        projectIds: null,
      },
      {
        clientGeneratedId: "77b89f38-e605-4ee5-b1fa-632ec1ee5630",
        projectId: "project-a",
        categoryId: "category-a",
        occurredOn: "2026-11-27",
        amount: "1.00",
        currencyCode: "BAM",
      },
    );

    expect(result).toMatchObject({ outcome: "FORBIDDEN" });
    expect(connect).not.toHaveBeenCalled();
  });

  it("OWNER i ADMIN zadržavaju upravljanje, a PM ne dobija upravljanje projektom", () => {
    for (const role of ["OWNER", "ADMIN"] as const) {
      expect(can([role], "projects.manage")).toBe(true);
      expect(can([role], "projects.budget.manage")).toBe(true);
      expect(can([role], "projects.costs.book")).toBe(true);
    }
    expect(can(["PROJECT_MANAGER"], "projects.manage")).toBe(false);
    expect(can(["PROJECT_MANAGER"], "projects.budget.manage")).toBe(true);
    expect(can(["PROJECT_MANAGER"], "projects.costs.book")).toBe(true);
  });
});
