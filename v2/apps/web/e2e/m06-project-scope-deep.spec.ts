/** M06 kritični tokovi: projekat po PROJECTS opsegu, ACCOUNTANT read-only i zatvoren projekat. */
import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { test } from "./helpers/annotate";
import { apiGet, apiPost, type FetchResult } from "./helpers/api";
import { E2E_USERS, loginUi, requireE2ePassword } from "./helpers/auth";
import { expectHeading } from "./helpers/assert";

const PROJECT_DIONICA = "prj_dionica";
const PROJECT_MOST = "prj_most";
const E2E_COST_CATEGORY = "cc_demo_m06_e2e";
const E2E_COST_NOTE = "M06 E2E: demonstracijski trošak za čitanje";

type CostEntry = { id: string; note: string | null };

function entriesFrom(result: FetchResult): CostEntry[] {
  expect(result.status, JSON.stringify(result.body)).toBe(200);
  const envelope = result.body as { success?: boolean; data?: { entries?: CostEntry[] } };
  expect(envelope.success).toBe(true);
  return envelope.data?.entries ?? [];
}

function validManualCost(projectId: string, note: string): Record<string, unknown> {
  return {
    clientGeneratedId: randomUUID(),
    projectId,
    phaseId: null,
    categoryId: E2E_COST_CATEGORY,
    occurredOn: new Date().toISOString().slice(0, 10),
    amount: "1.00",
    currencyCode: "BAM",
    note,
  };
}

test.beforeAll(() => {
  requireE2ePassword();
});

test.describe("M06 kritični tokovi", { tag: ["@deep", "@deep-evidencija"] }, () => {
  test("PM PROJECTS vidi Dionicu, ali ne vidi Most u Kaknju", async ({ page }) => {
    await loginUi(page, E2E_USERS.pm);
    await page.goto("/ured/projekti");
    await expectHeading(page, "Projekti");
    await expect(
      page.getByRole("button", { name: "Otvori projekat Dionica Visoko–Kiseljak, km 12+400" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Otvori projekat Rekonstrukcija mosta u Kaknju" }),
    ).toHaveCount(0);

    const direct = await apiGet(page, `/api/projects/${PROJECT_MOST}`);
    expect(direct.status).toBe(403);
    expect(direct.body).toMatchObject({ success: false, error: { code: "FORBIDDEN" } });
  });

  test("ACCOUNTANT vidi troškove, ali ne može knjižiti ručni trošak", async ({ page }) => {
    await loginUi(page, E2E_USERS.accountant);
    const before = entriesFrom(await apiGet(page, `/api/costs?projectId=${PROJECT_DIONICA}`));
    expect(before.some((entry) => entry.note === E2E_COST_NOTE)).toBe(true);

    await page.goto(`/ured/projekti/${PROJECT_DIONICA}?tab=costs`);
    await expect(page.getByText(E2E_COST_NOTE, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "+ Ručni trošak", exact: true })).toHaveCount(0);

    const denied = await apiPost(
      page,
      "/api/costs/manual",
      validManualCost(PROJECT_DIONICA, "E2E ACCOUNTANT pokušaj ručnog unosa"),
    );
    expect(denied.status).toBe(403);
    expect(denied.body).toMatchObject({ success: false, error: { code: "FORBIDDEN" } });

    const after = entriesFrom(await apiGet(page, `/api/costs?projectId=${PROJECT_DIONICA}`));
    expect(after.map((entry) => entry.id).sort()).toEqual(before.map((entry) => entry.id).sort());
  });

  test("zatvoren projekat odbija ručno knjiženje bez nuspojava", async ({ page }) => {
    await loginUi(page, E2E_USERS.owner);
    const project = await apiGet(page, `/api/projects/${PROJECT_MOST}`);
    expect(project.status).toBe(200);
    expect(project.body).toMatchObject({ success: true, data: { project: { status: "FINISHED" } } });

    const before = entriesFrom(await apiGet(page, `/api/costs?projectId=${PROJECT_MOST}`));
    const refused = await apiPost(
      page,
      "/api/costs/manual",
      validManualCost(PROJECT_MOST, "E2E pokušaj unosa na završenom projektu"),
    );
    expect(refused.status).toBe(400);
    expect(refused.body).toMatchObject({
      success: false,
      error: { code: "VALIDATION_FAILED", message: "Projekat nije pronađen ili je završen." },
    });

    const after = entriesFrom(await apiGet(page, `/api/costs?projectId=${PROJECT_MOST}`));
    expect(after.map((entry) => entry.id).sort()).toEqual(before.map((entry) => entry.id).sort());
  });
});
