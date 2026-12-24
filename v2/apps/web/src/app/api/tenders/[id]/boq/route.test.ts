import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const deps = vi.hoisted(() => ({
  guard: vi.fn(),
  getVerifiedPool: vi.fn(),
  listTenderBoq: vi.fn(),
}));

vi.mock("@/server/guard", () => ({ guard: deps.guard }));
vi.mock("@/server/db", () => ({ getVerifiedPool: deps.getVerifiedPool }));
vi.mock("@/server/tender-pricing", () => ({ listTenderBoq: deps.listTenderBoq }));

import { GET } from "./route";

const accountant = {
  userId: "usr_accountant",
  companyId: "cmp_test",
  roles: ["ACCOUNTANT"],
  scope: "COMPANY",
  projectIds: null,
};

const owner = { ...accountant, userId: "usr_owner", roles: ["OWNER"] };
const item = {
  id: "tbi_test",
  code: "01",
  description: "Trošak ne smije biti vidljiv računovođi",
  unit: "m3",
  quantity: "10.000",
  unitCostAmount: "100.00",
  unitPriceAmount: "125.00",
  totalCostAmount: "1000.00",
  sortOrder: 0,
};

const request = () => new NextRequest("http://localhost/api/tenders/tnd_test/boq");
const context = { params: Promise.resolve({ id: "tnd_test" }) };

describe("GET /api/tenders/:id/boq authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    deps.getVerifiedPool.mockResolvedValue({});
    deps.listTenderBoq.mockResolvedValue([item]);
    deps.guard.mockResolvedValue({ ok: true, ctx: owner });
  });

  it("ACCOUNTANT is denied before the internal BOQ service is called", async () => {
    deps.guard.mockImplementation(async (_request: NextRequest, permission: string) =>
      permission === "tenders.price.manage"
        ? { ok: false, response: Response.json({ success: false, error: { code: "FORBIDDEN" } }, { status: 403 }) }
        : { ok: true, ctx: accountant },
    );

    const response = await GET(request(), context);

    expect(response.status).toBe(403);
    expect(deps.guard).toHaveBeenCalledWith(expect.any(NextRequest), "tenders.price.manage");
    expect(deps.listTenderBoq).not.toHaveBeenCalled();
  });

  it("OWNER retains BOQ access including the internal cost fields", async () => {
    const response = await GET(request(), context);

    expect(response.status).toBe(200);
    expect((await response.json()).data.items[0]).toMatchObject({
      unitCostAmount: "100.00",
      totalCostAmount: "1000.00",
    });
  });
});
