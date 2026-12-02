import { describe, expect, it } from "vitest";
import { isProjectInScope, projectScopePredicate, scopedProjectIds } from "./project-scope";

describe("M06 project-scope helper", () => {
  it("koristi isključivo sesijski skup za PROJECTS, a COMPANY ostavlja bez filtera", () => {
    const pm = { scope: "PROJECTS" as const, projectIds: ["projekat-a"] };
    expect(isProjectInScope(pm, "projekat-a")).toBe(true);
    expect(isProjectInScope(pm, "projekat-b")).toBe(false);
    expect(isProjectInScope({ scope: "PROJECTS", projectIds: [] }, "projekat-a")).toBe(false);
    expect(isProjectInScope({ scope: "COMPANY", projectIds: null }, "projekat-b")).toBe(true);
    expect(scopedProjectIds(pm)).toEqual(["projekat-a"]);
    expect(scopedProjectIds({ scope: "COMPANY", projectIds: null })).toBeNull();
  });

  it("lista koristi vezani ANY filter ili false za prazan sesijski skup", () => {
    const params: unknown[] = ["firma-1"];
    expect(projectScopePredicate({ scope: "PROJECTS", projectIds: ["a", "b"] }, params, "p.id"))
      .toBe("p.id = ANY($2::text[])");
    expect(params).toEqual(["firma-1", ["a", "b"]]);
    expect(projectScopePredicate({ scope: "PROJECTS", projectIds: [] }, params, "p.id")).toBe("FALSE");
    expect(projectScopePredicate({ scope: "COMPANY", projectIds: null }, params, "p.id")).toBe("TRUE");
  });
});
