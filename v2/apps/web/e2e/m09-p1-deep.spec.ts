import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { companyId, withCompany } from "@gradix/db";
import { Pool } from "pg";
import { test } from "./helpers/annotate";
import {
  apiGet,
  apiPatch,
  apiPost,
  createMachine,
  listEquipmentCategories,
  uniqueCode,
} from "./helpers/api";
import { E2E_USERS, loginApi, logoutUi, requireE2ePassword } from "./helpers/auth";

const ABOVE_THRESHOLD = "700.00"; // demo company threshold defaults to 500.00 BAM

type OrderRow = {
  id: string;
  description: string;
  status: string;
  planned_cost_amount: string | null;
  approval_status: "OPEN" | "APPROVED" | "REJECTED" | null;
};

test.beforeAll(() => {
  requireE2ePassword();
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL nije postavljen za M09 P1 E2E.");
});

async function setupMachineAsMechanic(page: Parameters<typeof loginApi>[0]) {
  await loginApi(page, E2E_USERS.admin);
  const categories = await listEquipmentCategories(page);
  expect(categories.length, "seeded equipment category list").toBeGreaterThan(0);
  const code = `M09-${randomUUID().replace(/-/g, "").slice(0, 14).toUpperCase()}`;
  const machine = await createMachine(page, categories[0]!.id, { code });
  await logoutUi(page);
  await loginApi(page, E2E_USERS.mechanic);
  return machine;
}

async function createManualOrder(page: Parameters<typeof apiPost>[0], machineId: string, plannedCostAmount: string) {
  const description = `M09 P1 ${uniqueCode("order")}`;
  const response = await apiPost(page, "/api/service-orders", {
    machineId,
    origin: "MANUAL",
    kind: "INTERNAL",
    priority: "HIGH",
    description,
    plannedCostAmount,
  });
  expect(response.status, JSON.stringify(response.body)).toBe(200);
  const id = String((response.body as { data?: { id?: string } }).data?.id ?? "");
  expect(id, "service order id").toBeTruthy();
  return { id, description };
}

async function orderForMachine(page: Parameters<typeof apiGet>[0], machineId: string, orderId: string): Promise<OrderRow> {
  const response = await apiGet(page, `/api/service-orders?machine=${encodeURIComponent(machineId)}`);
  expect(response.status, JSON.stringify(response.body)).toBe(200);
  const rows = (response.body as { data?: { orders?: OrderRow[] } }).data?.orders ?? [];
  const row = rows.find((candidate) => candidate.id === orderId);
  expect(row, `order ${orderId} is listed`).toBeTruthy();
  return row!;
}

async function switchUser(page: Parameters<typeof logoutUi>[0], email: string): Promise<void> {
  await logoutUi(page);
  await loginApi(page, email);
}

test.describe("M09 P1 servisni nalog", { tag: ["@deep", "@deep-mehanizacija"] }, () => {
  test.describe.configure({ timeout: 90_000 });

  test("negativan predračun vraća PLANNED_COST_INVALID bez naloga i zahtjeva", async ({ page }) => {
    const machine = await setupMachineAsMechanic(page);
    const description = `M09 P1 negative ${uniqueCode("estimate")}`;
    const me = await apiGet(page, "/api/me");
    expect(me.status, JSON.stringify(me.body)).toBe(200);
    const meData = (me.body as {
      data?: { user?: { id?: string }; company?: { id?: string } };
    }).data;
    const userId = String(meData?.user?.id ?? "");
    const tenantId = String(meData?.company?.id ?? "");
    expect(userId, "mechanic user id").toBeTruthy();
    expect(tenantId, "company id").toBeTruthy();

    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    try {
      const approvalCount = async () => withCompany(pool, companyId(tenantId), async (client) => {
        const result = await client.query<{ count: number }>(
          `SELECT count(*)::int AS count FROM public.approval_requests
            WHERE company_id = $1 AND subject_type = 'service_order' AND requested_by = $2`,
          [tenantId, userId],
        );
        return result.rows[0]?.count ?? 0;
      });
      const before = await approvalCount();
      const response = await apiPost(page, "/api/service-orders", {
        machineId: machine.id,
        origin: "MANUAL",
        kind: "INTERNAL",
        priority: "HIGH",
        description,
        plannedCostAmount: "-17.50",
      });
      expect(response.status, JSON.stringify(response.body)).toBe(400);
      expect((response.body as { error?: { code?: string } }).error?.code).toBe("PLANNED_COST_INVALID");
      const after = await approvalCount();
      expect(after, "invalid estimate creates no approval request").toBe(before);

      const list = await apiGet(page, `/api/service-orders?machine=${encodeURIComponent(machine.id)}`);
      expect(list.status, JSON.stringify(list.body)).toBe(200);
      const orders = (list.body as { data?: { orders?: OrderRow[] } }).data?.orders ?? [];
      expect(orders.filter((order) => order.description === description)).toHaveLength(0);
    } finally {
      await pool.end();
    }
  });

  test("iznad praga traži odluku; PATCH obnavlja OPEN zahtjev, stara odluka ne otključava start", async ({ page }) => {
    const machine = await setupMachineAsMechanic(page);
    const refreshed = await createManualOrder(page, machine.id, ABOVE_THRESHOLD);
    expect(await orderForMachine(page, machine.id, refreshed.id)).toMatchObject({
      planned_cost_amount: ABOVE_THRESHOLD,
      approval_status: "OPEN",
    });

    const blocked = await apiPost(page, `/api/service-orders/${refreshed.id}/start`, {});
    expect(blocked.status, JSON.stringify(blocked.body)).toBe(409);
    expect((blocked.body as { error?: { code?: string } }).error?.code).toBe("CONFLICT");

    const patch = await apiPatch(page, `/api/service-orders/${refreshed.id}`, { plannedCostAmount: "800.00" });
    expect(patch.status, JSON.stringify(patch.body)).toBe(200);
    expect(await orderForMachine(page, machine.id, refreshed.id)).toMatchObject({
      planned_cost_amount: "800.00",
      approval_status: "OPEN",
    });
    const stale = await createManualOrder(page, machine.id, ABOVE_THRESHOLD);
    await switchUser(page, E2E_USERS.owner);
    const ownerDecision = await apiPost(page, `/api/service-orders/${refreshed.id}/approve`, {});
    expect(ownerDecision.status, JSON.stringify(ownerDecision.body)).toBe(200);
    const oldDecision = await apiPost(page, `/api/service-orders/${stale.id}/approve`, {});
    expect(oldDecision.status, JSON.stringify(oldDecision.body)).toBe(200);

    await switchUser(page, E2E_USERS.mechanic);
    const refreshedStart = await apiPost(page, `/api/service-orders/${refreshed.id}/start`, {});
    expect(refreshedStart.status, JSON.stringify(refreshedStart.body)).toBe(200);
    const changed = await apiPatch(page, `/api/service-orders/${stale.id}`, { plannedCostAmount: "900.00" });
    expect(changed.status, JSON.stringify(changed.body)).toBe(200);
    expect(await orderForMachine(page, machine.id, stale.id)).toMatchObject({
      planned_cost_amount: "900.00",
      approval_status: "OPEN",
    });
    const staleStart = await apiPost(page, `/api/service-orders/${stale.id}/start`, {});
    expect(staleStart.status, JSON.stringify(staleStart.body)).toBe(409);
    expect((staleStart.body as { error?: { code?: string } }).error?.code).toBe("CONFLICT");

    await switchUser(page, E2E_USERS.owner);
    const renewedDecision = await apiPost(page, `/api/service-orders/${stale.id}/approve`, {});
    expect(renewedDecision.status, JSON.stringify(renewedDecision.body)).toBe(200);
    await switchUser(page, E2E_USERS.mechanic);
    const finalStart = await apiPost(page, `/api/service-orders/${stale.id}/start`, {});
    expect(finalStart.status, JSON.stringify(finalStart.body)).toBe(200);
  });

  test("stvarni trošak 0 uz pozitivan predračun knjiži 0 u M6 ledger", async ({ page }) => {
    const machine = await setupMachineAsMechanic(page);
    const order = await createManualOrder(page, machine.id, ABOVE_THRESHOLD);

    await switchUser(page, E2E_USERS.owner);
    const approval = await apiPost(page, `/api/service-orders/${order.id}/approve`, {});
    expect(approval.status, JSON.stringify(approval.body)).toBe(200);
    await switchUser(page, E2E_USERS.mechanic);
    const started = await apiPost(page, `/api/service-orders/${order.id}/start`, {});
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    const finished = await apiPost(page, `/api/service-orders/${order.id}/finish`, { laborHours: "0" });
    expect(finished.status, JSON.stringify(finished.body)).toBe(200);

    const detailResponse = await apiGet(page, `/api/service-orders/${order.id}`);
    expect(detailResponse.status, JSON.stringify(detailResponse.body)).toBe(200);
    const detail = (detailResponse.body as {
      data?: {
        order?: { status: string; planned_cost_amount: string | null; total_cost_amount: string };
        costEntry?: {
          amount_amount: string | null;
          status: string;
          project_id: string | null;
          machine_id: string | null;
          entry_count: number;
        } | null;
      };
    }).data;
    expect(detail?.order).toMatchObject({
      status: "DONE",
      planned_cost_amount: ABOVE_THRESHOLD,
      total_cost_amount: "0.00",
    });
    expect(detail?.costEntry).toMatchObject({
      amount_amount: "0.00",
      status: "POSTED",
      project_id: null,
      machine_id: machine.id,
      entry_count: 1,
    });
  });
});
