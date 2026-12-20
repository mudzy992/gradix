import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const deps = vi.hoisted(() => ({
  guard: vi.fn(),
  getVerifiedPool: vi.fn(),
  patchTender: vi.fn(),
}));

vi.mock("@/server/guard", () => ({ guard: deps.guard }));
vi.mock("@/server/db", () => ({ getVerifiedPool: deps.getVerifiedPool }));
vi.mock("@/server/tender-service", () => ({ patchTender: deps.patchTender, getTender: vi.fn() }));

import { PATCH } from "./route";

const request = () => new NextRequest("http://localhost/api/tenders/tnd_test", {
  method: "PATCH",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ title: "Unauthenticated write" }),
});
const context = { params: Promise.resolve({ id: "tnd_test" }) };

describe("PATCH /api/tenders/:id authentication", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    deps.guard.mockResolvedValue({
      ok: false,
      response: Response.json(
        { success: false, error: { code: "UNAUTHENTICATED", message: "Prijava je obavezna." } },
        { status: 401 },
      ),
    });
  });

  it("rejects an anonymous request before pool/service access", async () => {
    const response = await PATCH(request(), context);

    expect(response.status).toBe(401);
    expect(deps.guard).toHaveBeenCalledWith(expect.any(NextRequest), "tenders.manage");
    expect(deps.getVerifiedPool).not.toHaveBeenCalled();
    expect(deps.patchTender).not.toHaveBeenCalled();
  });
});
