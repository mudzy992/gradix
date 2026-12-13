/**
 * Deep Mehanizacija — API create sati/gorivo/ture + UI page assert.
 * Liste mogu filtrirati po datumu/strani; assert = API OK + heading (ne ovisi o list view).
 */
import { expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { test } from "./helpers/annotate";
import {
  apiGet,
  apiPatch,
  apiPost,
  createMachine,
  createProject,
  createWorker,
  listEquipmentCategories,
  uniqueCode,
} from "./helpers/api";
import { E2E_USERS, loginApi, logoutUi, requireE2ePassword } from "./helpers/auth";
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

// P5 — među-modulski ugovor: odobren kvar → jedan nalog → M6 mašinski trošak + idempotentan OUT.
test.describe("M09 P5 service handoff", { tag: ["@deep", "@deep-mehanizacija"] }, () => {
  test("APPROVED fault ostaje jedan nalog, M6 knjiži samo mašinu, ponovljeni PART daje jedan OUT", async ({ page }) => {
    const { machine, faultId } = await createFaultScenario(page, E2E_USERS.owner, "700.00");
    const faultApproval = await apiPost(page, `/api/machine-faults/${faultId}/approve`, {});
    expect(faultApproval.status, JSON.stringify(faultApproval.body)).toBe(200);

    const orderResponse = await apiGet(page, `/api/service-orders?machine=${machine.id}`);
    const orderRows = (orderResponse.body as {
      data?: { orders?: Array<{ id: string; fault_id: string | null; origin: string }> };
    }).data?.orders ?? [];
    const linkedOrders = orderRows.filter((order) => order.fault_id === faultId && order.origin === "FAULT");
    expect(linkedOrders).toHaveLength(1);
    const orderId = linkedOrders[0]?.id;
    if (!orderId) throw new Error("APPROVED fault nije otvorio servisni nalog.");

    // Fault approval is not a service-order estimate approval; reset the estimate below threshold
    // so the mechanic can execute the approved handoff without an unrelated approval fixture.
    const resetEstimate = await apiPatch(page, `/api/service-orders/${orderId}`, { plannedCostAmount: "0.00" });
    expect(resetEstimate.status, JSON.stringify(resetEstimate.body)).toBe(200);

    await logoutUi(page);
    await loginApi(page, E2E_USERS.mechanic);
    const stockItemResponse = await apiPost(page, "/api/stock-items", {
      code: uniqueCode("m09_part"),
      name: `M09 P5 part ${Date.now()}`,
      unit: "kom",
      minQuantity: "0",
    });
    expect(stockItemResponse.status, JSON.stringify(stockItemResponse.body)).toBe(200);
    const stockItemId = String((stockItemResponse.body as { data?: { id?: string } }).data?.id ?? "");
    if (!stockItemId) throw new Error("Stock item nije kreiran.");

    const receipt = await apiPost(page, "/api/stock-movements", {
      itemId: stockItemId,
      kind: "IN",
      quantity: "2",
      unitCostAmount: "12.00",
      note: "M09 P5 E2E prijem",
    });
    expect(receipt.status, JSON.stringify(receipt.body)).toBe(200);

    const actionId = uniqueCode("m09_out");
    const partAction = () => ({
      localId: randomUUID(),
      entityType: "service_order_action",
      actionId,
      serviceOrderId: orderId,
      deviceSentAt: new Date().toISOString(),
      action: {
        kind: "PART",
        laborHours: null,
        externalCostAmount: null,
        warrantyUntil: null,
        note: null,
        part: { itemId: stockItemId, quantity: "1", unitCostAmount: null, note: "M09 P5 E2E" },
      },
    });
    const postPart = () => apiPost(page, "/api/sync/push", { items: [partAction()] });
    const firstPart = await postPart();
    expect(firstPart.status, JSON.stringify(firstPart.body)).toBe(200);
    const firstResult = (firstPart.body as { data?: { results?: Array<{ status: string }> } }).data?.results?.[0];
    expect(firstResult?.status).toBe("APPLIED");
    const retryPart = await postPart();
    expect(retryPart.status, JSON.stringify(retryPart.body)).toBe(200);
    const retryResult = (retryPart.body as { data?: { results?: Array<{ status: string }> } }).data?.results?.[0];
    expect(retryResult?.status).toBe("DUPLICATE");

    const started = await apiPost(page, `/api/service-orders/${orderId}/start`, {});
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    const finished = await apiPost(page, `/api/service-orders/${orderId}/finish`, { laborHours: "0" });
    expect(finished.status, JSON.stringify(finished.body)).toBe(200);

    const detailResponse = await apiGet(page, `/api/service-orders/${orderId}`);
    expect(detailResponse.status, JSON.stringify(detailResponse.body)).toBe(200);
    const detail = (detailResponse.body as {
      data?: {
        order?: {
          machine_id: string;
          project_id: string | null;
          planned_cost_amount: string | null;
          external_cost_amount: string;
          total_cost_amount: string;
        };
        costEntry?: {
          id: string;
          amount_amount: string | null;
          status: string;
          project_id: string | null;
          machine_id: string | null;
          entry_count: number;
        } | null;
        parts?: Array<{ id: string; item_id: string }>;
      };
    }).data;
    expect(detail?.order).toMatchObject({
      machine_id: machine.id,
      project_id: null,
      planned_cost_amount: "0.00",
      external_cost_amount: "0.00",
      total_cost_amount: "12.00",
    });
    expect(detail?.costEntry).toMatchObject({
      amount_amount: "12.00",
      status: "POSTED",
      project_id: null,
      machine_id: machine.id,
      entry_count: 1,
    });
    expect(detail?.parts?.filter((part) => part.item_id === stockItemId)).toHaveLength(1);

    const movementResponse = await apiGet(page, `/api/stock-movements?item=${stockItemId}`);
    expect(movementResponse.status, JSON.stringify(movementResponse.body)).toBe(200);
    const movements = (movementResponse.body as {
      data?: { movements?: Array<{ kind: string; quantity: string; source_type: string | null; source_id: string | null }> };
    }).data?.movements ?? [];
    const partSourceId = `${orderId}:sop_${actionId}`;
    const serviceOuts = movements.filter(
      (movement) => movement.kind === "OUT" && movement.source_type === "SERVICE_ORDER" && movement.source_id === partSourceId,
    );
    expect(serviceOuts).toHaveLength(1);
    expect(serviceOuts[0]).toMatchObject({
      quantity: "1.000",
      source_type: "SERVICE_ORDER",
      source_id: partSourceId,
    });
  });
});
