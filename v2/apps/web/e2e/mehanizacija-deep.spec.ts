/**
 * Deep Mehanizacija — API create sati/gorivo/ture + UI page assert.
 * Liste mogu filtrirati po datumu/strani; assert = API OK + heading (ne ovisi o list view).
 */
import { expect, type Page } from "@playwright/test";
import { test } from "./helpers/annotate";
import {
  apiGet,
  apiPost,
  createMachine,
  createProject,
  createWorker,
  listEquipmentCategories,
  uniqueCode,
} from "./helpers/api";
import { E2E_USERS, loginApi, requireE2ePassword } from "./helpers/auth";
import { expectHeading } from "./helpers/assert";

test.beforeAll(() => {
  requireE2ePassword();
});

async function setupMachine(page: Page) {
  await loginApi(page, E2E_USERS.admin);
  const categories = await listEquipmentCategories(page);
  const machine = await createMachine(page, categories[0]!.id);
  const project = await createProject(page);
  const worker = await createWorker(page);
  return { machine, project, worker };
}

function isoHoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

test.describe("mehanizacija deep", { tag: ["@deep", "@deep-mehanizacija"] }, () => {
  test("sati mašine: API unos + UI stranica", async ({ page }) => {
    const { machine, project, worker } = await setupMachine(page);
    const note = `E2ESAT${Date.now()}`;
    const res = await apiPost(page, "/api/machine-work-logs", {
      machineId: machine.id,
      workerId: worker.id,
      projectId: project.id,
      startedAt: isoHoursAgo(3),
      endedAt: isoHoursAgo(1),
      mode: "WORK",
      note,
    });
    expect(res.status < 400, JSON.stringify(res.body)).toBeTruthy();
    expect(machine.code).toBeTruthy();
    await page.goto("/ured/sati-masine");
    await expectHeading(page, "Sati mašina");
  });

  test("gorivo: API unos + UI stranica", async ({ page }) => {
    const { machine, project, worker } = await setupMachine(page);
    const res = await apiPost(page, "/api/fuel-entries", {
      machineId: machine.id,
      driverWorkerId: worker.id,
      projectId: project.id,
      filledAt: new Date().toISOString(),
      liters: 12.5,
      totalAmount: "50.00",
      currencyCode: "BAM",
      note: uniqueCode("fuel"),
    });
    expect(res.status < 400, JSON.stringify(res.body)).toBeTruthy();
    await page.goto("/ured/gorivo");
    await expectHeading(page, "Gorivo");
  });

  test("ture: API unos + UI stranica", async ({ page }) => {
    const { machine, project, worker } = await setupMachine(page);
    const res = await apiPost(page, "/api/hauls", {
      machineId: machine.id,
      driverWorkerId: worker.id,
      projectId: project.id,
      hauledAt: new Date().toISOString(),
      originText: "E2E origin",
      destinationText: "E2E dest",
      materialText: "šljunak",
      quantity: 10,
      quantityUnit: "M3",
      tripCount: 2,
      note: uniqueCode("haul"),
    });
    expect(res.status < 400, JSON.stringify(res.body)).toBeTruthy();
    await page.goto("/ured/ture");
    await expectHeading(page, "Ture");
  });

  test("stranice dnevni pregled i kvarovi renderuju se za admina", async ({ page }) => {
    await loginApi(page, E2E_USERS.admin);
    await page.goto("/ured/dnevni-pregled");
    await expectHeading(page, "Dnevni pregled");
    await page.goto("/ured/kvarovi");
    await expectHeading(page, "Kvarovi");
  });
});

async function createFaultScenario(page: Page, email: string, estimatedCostAmount?: string) {
  await loginApi(page, email);
  const categories = await listEquipmentCategories(page);
  const machine = await createMachine(page, categories[0]!.id);
  const title = uniqueCode("M05-kvar");
  const response = await apiPost(page, "/api/machine-faults", {
    machineId: machine.id,
    reportedAt: new Date().toISOString(),
    title,
    priority: "HIGH",
    ...(estimatedCostAmount === undefined ? {} : { estimatedCostAmount, currencyCode: "BAM" }),
  });
  expect(response.status, JSON.stringify(response.body)).toBe(200);
  const data = (response.body as { data?: { id?: string } }).data;
  expect(data?.id, "fault id").toBeTruthy();
  return { machine, faultId: data!.id! };
}

test.describe("M05 fault approval", { tag: ["@deep", "@deep-mehanizacija"] }, () => {
  test("revise iznad praga ne može odobriti kvar niti otvoriti nalog", async ({ page }) => {
    const { machine, faultId } = await createFaultScenario(page, E2E_USERS.owner, "700.00");
    const revise = await apiPost(page, `/api/machine-faults/${faultId}/revise`, {
      reason: "E2E pokušaj odobrenja kroz revise.",
      payload: { status: "APPROVED" },
    });
    expect(revise.status).toBe(403);
    expect((revise.body as { error?: { code?: string } }).error?.code).toBe("NEEDS_APPROVAL");

    const list = await apiGet(page, "/api/machine-faults");
    const faults = (list.body as { data?: { faults?: Array<{ id: string; status: string; approval_status: string | null }> } })
      .data?.faults ?? [];
    expect(faults.find((fault) => fault.id === faultId)).toMatchObject({
      status: "WAITING_APPROVAL",
      approval_status: "OPEN",
    });
    const orders = await apiGet(page, `/api/service-orders?machine=${machine.id}`);
    const rows = (orders.body as { data?: { orders?: Array<{ fault_id: string | null }> } }).data?.orders ?? [];
    expect(rows.filter((order) => order.fault_id === faultId)).toHaveLength(0);
  });

  test("M9 odbija servisni nalog vezan za OPEN kvar", async ({ page }) => {
    const { machine, faultId } = await createFaultScenario(page, E2E_USERS.admin);
    const order = await apiPost(page, "/api/service-orders", {
      machineId: machine.id,
      faultId,
      origin: "FAULT",
      kind: "INTERNAL",
      priority: "HIGH",
      description: "E2E nalog prije odobrenja.",
    });
    expect(order.status).toBe(403);
    expect((order.body as { error?: { code?: string } }).error?.code).toBe("FAULT_NOT_APPROVED");
    const orders = await apiGet(page, `/api/service-orders?machine=${machine.id}`);
    const rows = (orders.body as { data?: { orders?: Array<{ fault_id: string | null }> } }).data?.orders ?? [];
    expect(rows.filter((row) => row.fault_id === faultId)).toHaveLength(0);
  });

  test("OWNER approve otvara tačno jedan servisni nalog", async ({ page }) => {
    const { machine, faultId } = await createFaultScenario(page, E2E_USERS.owner, "700.00");
    const approve = await apiPost(page, `/api/machine-faults/${faultId}/approve`, {});
    expect(approve.status).toBe(200);

    const faultsResponse = await apiGet(page, "/api/machine-faults");
    const faults = (faultsResponse.body as {
      data?: { faults?: Array<{ id: string; status: string; approval_status: string | null }> };
    }).data?.faults ?? [];
    expect(faults.find((fault) => fault.id === faultId)).toMatchObject({
      status: "APPROVED",
      approval_status: "APPROVED",
    });
    const ordersResponse = await apiGet(page, `/api/service-orders?machine=${machine.id}`);
    const orders = (ordersResponse.body as {
      data?: { orders?: Array<{ fault_id: string | null; origin: string }> };
    }).data?.orders ?? [];
    expect(orders.filter((order) => order.fault_id === faultId && order.origin === "FAULT")).toHaveLength(1);
  });

  test("ADMIN approve otvara tačno jedan servisni nalog", async ({ page }) => {
    const { machine, faultId } = await createFaultScenario(page, E2E_USERS.admin, "700.00");
    const approve = await apiPost(page, `/api/machine-faults/${faultId}/approve`, {});
    expect(approve.status).toBe(200);

    const faultsResponse = await apiGet(page, "/api/machine-faults");
    const faults = (faultsResponse.body as {
      data?: { faults?: Array<{ id: string; status: string; approval_status: string | null }> };
    }).data?.faults ?? [];
    expect(faults.find((fault) => fault.id === faultId)).toMatchObject({
      status: "APPROVED",
      approval_status: "APPROVED",
    });
    const ordersResponse = await apiGet(page, `/api/service-orders?machine=${machine.id}`);
    const orders = (ordersResponse.body as {
      data?: { orders?: Array<{ fault_id: string | null; origin: string }> };
    }).data?.orders ?? [];
    expect(orders.filter((order) => order.fault_id === faultId && order.origin === "FAULT")).toHaveLength(1);
  });
});
