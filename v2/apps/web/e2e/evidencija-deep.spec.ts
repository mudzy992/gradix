/**
 * Deep Evidencija — self-owned partner/tender/project/worker/machine + UI assert.
 * Prilozi MinIO: CI-SKIP (vidi e2e-coverage MATRIX).
 */
import { expect, type Page } from "@playwright/test";
import { test } from "./helpers/annotate";
import {
  apiGet,
  apiPatch,
  apiPost,
  completeTenderChecklist,
  convertTender,
  createMachine,
  createPartner,
  createProject,
  createTender,
  createWorker,
  ensureTenderPriceRevision,
  decideTender,
  listEquipmentCategories,
  patchTenderStatus,
  putTenderOutcome,
  walkTenderToWon,
} from "./helpers/api";
import { E2E_USERS, loginApi, loginUi, logoutUi, requireE2ePassword } from "./helpers/auth";
import { expectHeading } from "./helpers/assert";

type ApiResult = Awaited<ReturnType<typeof apiGet>>;

function apiData<T>(result: ApiResult, label: string): T {
  expect(result.status, `${label}: ${result.status} ${JSON.stringify(result.body)}`).toBeLessThan(400);
  expect(result.body.success, label).toBe(true);
  return result.body.data as T;
}

function expectApiError(result: ApiResult, code: string, label: string): void {
  expect(result.status, label).toBeGreaterThanOrEqual(400);
  expect((result.body.error as { code?: string } | undefined)?.code, label).toBe(code);
}

async function createTenderWithBoq(page: Page): Promise<{ id: string; title: string }> {
  const partner = await createPartner(page);
  const tender = await createTender(page, partner.id);
  apiData<{ id: string }>(await apiPost(page, `/api/tenders/${tender.id}/boq`, {
    code: "E2E-01",
    description: "E2E beton sa internim troškom",
    unit: "m3",
    quantity: "10",
    unitCostAmount: "100.00",
    unitPriceAmount: "125.00",
  }), "tenders.boq.create");
  return tender;
}

async function createPricedTender(page: Page): Promise<{ id: string; title: string }> {
  const tender = await createTenderWithBoq(page);
  const revision = apiData<{ revision: number; needsApproval: boolean; offeredValueAmount: string }>(
    await apiPost(page, `/api/tenders/${tender.id}/price-revisions`, {
      markupPct: "20.00",
      riskReservePct: "0.00",
      discountPct: "0.00",
      reason: "E2E: početna odobrena ponuda",
    }),
    "tenders.price-revisions.create initial",
  );
  expect(revision).toMatchObject({ revision: 1, needsApproval: false, offeredValueAmount: "1200.00" });
  return tender;
}

async function prepareTenderForSubmission(page: Page, tenderId: string): Promise<void> {
  await patchTenderStatus(page, tenderId, "GO_NO_GO");
  await decideTender(page, tenderId, true);
  await patchTenderStatus(page, tenderId, "PREPARATION", {
    deadlineAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    questionsDeadlineAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
  });
  await completeTenderChecklist(page, tenderId);
}

test.beforeAll(() => {
  requireE2ePassword();
});

test.describe("evidencija deep", { tag: ["@deep", "@deep-evidencija"] }, () => {
  test("partner + tender OPPORTUNITY→…→WON→convert; UI vidi tender", async ({ page }) => {
    await loginApi(page, E2E_USERS.admin);
    const partner = await createPartner(page);
    const tender = await createTender(page, partner.id);
    await walkTenderToWon(page, tender.id);
    const { projectId } = await convertTender(page, tender.id);
    expect(projectId).toBeTruthy();

    await page.goto("/ured/tenderi");
    await expectHeading(page, "Tenderi");
    await expect(page.getByText(tender.title, { exact: false }).first()).toBeVisible({ timeout: 15_000 });
  });

  test("projekat, radnik, mašina self-owned vidljivi u listama", async ({ page }) => {
    await loginApi(page, E2E_USERS.admin);
    const project = await createProject(page);
    const worker = await createWorker(page);
    const categories = await listEquipmentCategories(page);
    expect(categories.length, "seed kategorije").toBeGreaterThan(0);
    const machine = await createMachine(page, categories[0]!.id);

    await page.goto("/ured/projekti");
    await expectHeading(page, "Projekti");
    await expect(page.getByText(project.code, { exact: false }).first()).toBeVisible({ timeout: 15_000 });

    await page.goto("/ured/radnici");
    await expectHeading(page, "Radnici");
    expect(worker.id).toBeTruthy();
    await expect(page.getByText("E2E", { exact: false }).first()).toBeVisible({ timeout: 15_000 });

    await page.goto("/ured/masine");
    await expectHeading(page, "Mašine i vozila");
    await expect(page.getByText(machine.code, { exact: false }).first()).toBeVisible({ timeout: 15_000 });
  });

  test("partneri UI: self-owned CLIENT u listi", async ({ page }) => {
    await loginApi(page, E2E_USERS.admin);
    const partner = await createPartner(page, { kind: "CLIENT" });
    await page.goto("/ured/partneri");
    await expectHeading(page, "Partneri");
    await expect(page.getByText(partner.code, { exact: false }).first()).toBeVisible({ timeout: 15_000 });
  });

  test("rokovi render za admin; radnik vidi rokovi, ne uvoz", async ({ page }) => {
    await loginUi(page, E2E_USERS.admin);
    await page.goto("/ured/rokovi");
    await expectHeading(page, "Rokovi");
    await loginUi(page, E2E_USERS.worker);
    await page.goto("/ured/rokovi");
    await expectHeading(page, "Rokovi");
    await page.goto("/ured/uvoz");
    await expect(page.getByRole("heading", { name: "Nemate pristup ovoj stranici" })).toBeVisible();
  });

  test("tender LOST terminal; preskakanje OPPORTUNITY→WON odbijeno", async ({ page }) => {
    await loginApi(page, E2E_USERS.admin);
    const partner = await createPartner(page);
    const tender = await createTender(page, partner.id);
    await ensureTenderPriceRevision(page, tender.id);
    const bad = await apiPatch(page, `/api/tenders/${tender.id}`, { status: "WON" });
    expect(bad.status >= 400).toBeTruthy();
    await patchTenderStatus(page, tender.id, "GO_NO_GO");
    await decideTender(page, tender.id, true);
    await patchTenderStatus(page, tender.id, "PREPARATION", {
      deadlineAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    });
    await completeTenderChecklist(page, tender.id);
    await patchTenderStatus(page, tender.id, "SUBMITTED");
    /* `LOST` je izlaz iz evaluacije, ne iz pripreme — matrica ne dopušta preskakanje. */
    await putTenderOutcome(page, tender.id, "LOST");
    await patchTenderStatus(page, tender.id, "LOST");
    await page.goto(`/ured/tenderi`);
    await expect(page.getByText(tender.title, { exact: false }).first()).toBeVisible({ timeout: 15_000 });
  });

  test("M08 F001: ACCOUNTANT ne može čitati interni tender BOQ", async ({ page }) => {
    await loginApi(page, E2E_USERS.admin);
    const tender = await createTenderWithBoq(page);

    await logoutUi(page);
    await loginApi(page, E2E_USERS.accountant);
    const denied = await apiGet(page, `/api/tenders/${tender.id}/boq`);
    expectApiError(denied, "FORBIDDEN", "ACCOUNTANT BOQ access");
  });

  test("M08 F002: predaja je blokirana do odobrenja aktuelne revizije", async ({ page }) => {
    await loginApi(page, E2E_USERS.pm);
    const tender = await createPricedTender(page);
    const pending = apiData<{ revision: number; needsApproval: boolean; offeredValueAmount: string }>(
      await apiPost(page, `/api/tenders/${tender.id}/price-revisions`, {
        markupPct: "20.00",
        riskReservePct: "0.00",
        discountPct: "20.00",
        reason: "E2E: čeka odobrenje",
      }),
      "tenders.price-revisions pending",
    );
    expect(pending).toMatchObject({ revision: 2, needsApproval: true, offeredValueAmount: "960.00" });
    await prepareTenderForSubmission(page, tender.id);

    const denied = await apiPatch(page, `/api/tenders/${tender.id}`, { status: "SUBMITTED" });
    expectApiError(denied, "TENDER_PRICE_APPROVAL_REQUIRED", "SUBMITTED pending current revision");
    const blockedState = apiData<{ status: string; currentRevision: number; submittedValueAmount: string }>(
      await apiGet(page, `/api/tenders/${tender.id}`),
      "tenders.get after blocked submission",
    );
    expect(blockedState).toMatchObject({
      status: "PREPARATION",
      currentRevision: 2,
      submittedValueAmount: "960.00",
    });

    await logoutUi(page);
    await loginApi(page, E2E_USERS.admin);
    apiData(
      await apiPost(page, `/api/tenders/${tender.id}/price-revisions/2/approve`, {}),
      "tenders.price-revisions.approve",
    );
    await logoutUi(page);
    await loginApi(page, E2E_USERS.pm);
    await patchTenderStatus(page, tender.id, "SUBMITTED");
  });

  test("M08 F003: ručni iznos pravi MANUAL reviziju i prolazi OWNER/ADMIN odobrenje", async ({ page }) => {
    await loginApi(page, E2E_USERS.pm);
    const tender = await createPricedTender(page);
    const manual = await apiPatch(page, `/api/tenders/${tender.id}`, {
      submittedValueAmount: "1050.00",
      priceReason: "E2E: ručno usklađenje",
    });
    apiData(manual, "tenders.patch manual price");

    const current = apiData<{ currentRevision: number; priceSource: string; submittedValueAmount: string }>(
      await apiGet(page, `/api/tenders/${tender.id}`),
      "tenders.get manual price",
    );
    expect(current).toMatchObject({ currentRevision: 2, priceSource: "MANUAL", submittedValueAmount: "1050.00" });
    const revisions = apiData<{ revisions: Array<{
      revision: number; offeredValueAmount: string; directCostAmount: string;
      markupPct: string; reason: string | null; approvedAt: string | null;
    }> }>(await apiGet(page, `/api/tenders/${tender.id}/price-revisions`), "tenders.price-revisions list");
    expect(revisions.revisions).toHaveLength(2);
    expect(revisions.revisions.find((row) => row.revision === 1)).toMatchObject({
      offeredValueAmount: "1200.00",
      approvedAt: expect.any(String),
    });
    expect(revisions.revisions.find((row) => row.revision === 2)).toMatchObject({
      offeredValueAmount: "1050.00",
      directCostAmount: "1000.00",
      markupPct: "5.00",
      reason: "E2E: ručno usklađenje",
      approvedAt: null,
    });

    await logoutUi(page);
    await loginApi(page, E2E_USERS.admin);
    apiData(
      await apiPost(page, `/api/tenders/${tender.id}/price-revisions/2/approve`, {}),
      "tenders.price-revisions.approve manual",
    );
    const approved = apiData<{ revisions: Array<{ revision: number; approvedAt: string | null }> }>(
      await apiGet(page, `/api/tenders/${tender.id}/price-revisions`),
      "tenders.price-revisions approved list",
    );
    expect(approved.revisions.find((row) => row.revision === 2)?.approvedAt).toEqual(expect.any(String));
  });

  test("M08 F004: odbijen PATCH ne mijenja tender niti cjenovnu reviziju", async ({ page }) => {
    await loginApi(page, E2E_USERS.admin);
    const tender = await createPricedTender(page);
    const before = apiData<{
      title: string; status: string; currentRevision: number;
      submittedValueAmount: string; priceSource: string;
    }>(await apiGet(page, `/api/tenders/${tender.id}`), "tenders.get before rejected PATCH");

    const denied = await apiPatch(page, `/api/tenders/${tender.id}`, {
      title: "Ovaj naslov mora biti rollback-ovan",
      submittedValueAmount: "900.00",
      priceReason: "E2E: cijena uz nevažeći status",
      status: "WON",
    });
    expectApiError(denied, "TENDER_INVALID_STATUS", "invalid transition should reject all PATCH fields");

    const after = apiData<{
      title: string; status: string; currentRevision: number;
      submittedValueAmount: string; priceSource: string;
    }>(await apiGet(page, `/api/tenders/${tender.id}`), "tenders.get after rejected PATCH");
    expect(after).toMatchObject(before);
    const revisions = apiData<{ revisions: Array<{ revision: number }> }>(
      await apiGet(page, `/api/tenders/${tender.id}/price-revisions`),
      "tenders.price-revisions after rejected PATCH",
    );
    expect(revisions.revisions.map((row) => row.revision)).toEqual([1]);
  });

  test("M08 P6: konverzija koristi zadnju odobrenu reviziju", async ({ page }) => {
    await loginApi(page, E2E_USERS.admin);
    const tender = await createPricedTender(page);
    await walkTenderToWon(page, tender.id);

    const pending = apiData<{ revision: number; needsApproval: boolean; offeredValueAmount: string }>(
      await apiPost(page, `/api/tenders/${tender.id}/price-revisions`, {
        markupPct: "20.00",
        riskReservePct: "0.00",
        discountPct: "20.00",
        reason: "E2E: revizija čeka odobrenje",
      }),
      "tenders.price-revisions pending before conversion",
    );
    expect(pending).toMatchObject({ revision: 2, needsApproval: true, offeredValueAmount: "960.00" });

    const { projectId } = await convertTender(page, tender.id);
    const profitability = apiData<{ contract_value: string }>(
      await apiGet(page, `/api/projects/${projectId}/profitability`),
      "project profitability after tender conversion",
    );
    expect(profitability.contract_value).toBe("1200.00");
    const boq = apiData<{ items: Array<Record<string, unknown>> }>(
      await apiGet(page, `/api/projects/${projectId}/boq`),
      "project BOQ after tender conversion",
    );
    expect(boq.items[0]).toMatchObject({ code: "E2E-01", unit_price: "125.00" });
    expect("unit_cost" in boq.items[0]!).toBe(false);
    expectApiError(
      await apiPost(page, `/api/tenders/${tender.id}/convert`, {}),
      "ALREADY_CONVERTED",
      "conversion retry",
    );
  });
});
