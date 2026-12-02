import { describe, expect, it } from "vitest";
import { allowedTaskProject, taskScope, type TaskActor } from "./task-scope";

const pm: TaskActor = {
  userId: "pm-1",
  companyId: "company-1",
  roles: ["PROJECT_MANAGER"],
  scope: "PROJECTS",
  projectIds: ["project-a"],
};

describe("M06 scope zadataka", () => {
  it("koristi sesijske projekte u SQL-u i dopušta samo dodijeljeni projekat", () => {
    const params: unknown[] = ["company-1", "task-1"];
    expect(taskScope(pm, params, "t")).toBe("t.project_id = ANY($3::text[])");
    expect(params).toEqual(["company-1", "task-1", ["project-a"]]);
    expect(allowedTaskProject(pm, "project-a")).toBe(true);
    expect(allowedTaskProject(pm, "project-b")).toBe(false);
    expect(allowedTaskProject(pm, null)).toBe(false);
  });

  it("nema projektnog reda ni u SQL-u ni u pisanju za prazan PROJECTS skup", () => {
    const actor: TaskActor = { ...pm, projectIds: [] };
    const params: unknown[] = ["company-1", "task-1"];
    expect(taskScope(actor, params, "t")).toBe("FALSE");
    expect(params).toEqual(["company-1", "task-1"]);
    expect(allowedTaskProject(actor, "project-a")).toBe(false);
  });
});
