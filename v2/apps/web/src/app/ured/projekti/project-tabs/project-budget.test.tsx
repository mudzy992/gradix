// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProjectBudget } from "./project-budget";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("budžet projekta — prazan opseg", () => {
  it("prikaže prazno stanje budžeta bez rušenja ekrana", async () => {
    const budget = {
      revision: 0,
      revisions: [],
      lines: [],
      totals: {
        budget: "0.00",
        currency_code: "BAM",
        spent: "0.00",
        pending_count: 0,
        pending_amount: null,
        by_category: [],
      },
    };
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const data = url.includes("/budget")
        ? budget
        : url.includes("/cost-categories")
          ? { categories: [], unmapped_sources: [] }
          : { phases: [] };
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, data }),
        headers: { get: () => null },
      } as unknown as Response;
    }));

    render(<ProjectBudget projectId="project-a" canManage={false} />);

    expect(await screen.findByText("Nema budžetskih linija")).toBeInTheDocument();
    expect(screen.getByText(/budžet se postavlja po kategoriji/i)).toBeInTheDocument();
  });
});
