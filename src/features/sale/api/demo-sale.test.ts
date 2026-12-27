import { beforeEach, describe, expect, it, vi } from "vitest";

const getSales = vi.hoisted(() => vi.fn());
vi.mock("./sale", () => ({ getSales }));

const TOTAL = 120;
const ids = Array.from({ length: TOTAL }, (_, i) => `GR-${String(TOTAL - i).padStart(8, "0")}`);

describe("getDemoSales", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("VITE_VIEW_MODE", "klube");
    getSales.mockReset().mockImplementation(async({ page }: { page: number }) => ({
      content: ids.slice(page * 10, page * 10 + 10).map((id) => ({ id })),
      totalPages: TOTAL / 10,
      totalElements: TOTAL,
    }));
  });

  const load = async(page: number) => {
    const { getDemoSales } = await import("./demo-sale");
    return getDemoSales({ page, status: "PAID" });
  };

  it("fills a page with 10 sampled sales and keeps the filters", async() => {
    const result = await load(0);
    expect(result.content).toHaveLength(10);
    expect(result.content[0].id).toBe("GR-00000120");
    expect(getSales.mock.calls.map(([q]) => q.page)).toEqual([0, 1, 2, 3, 4]);
    expect(getSales.mock.calls.every(([q]) => q.status === "PAID")).toBe(true);
  });

  it("covers every sampled sale once across its pages", async() => {
    const first = await load(0);
    expect(first.totalPages).toBe(3);
    const all = [first, await load(1), await load(2)].flatMap((p) => p.content.map((s) => s.id));
    expect(all).toEqual(ids.filter((id) => Number(id.slice(3)) % 5 === 0));
  });
});
