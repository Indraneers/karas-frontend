import { describe, expect, it } from "vitest";
import { filterRows, groupRows, presetOf, presetRange, sizeQuantity } from "./report";
import { ReportRow } from "../types/report";

const row = (o: Partial<ReportRow>): ReportRow => ({
  categoryId: "c", categoryName: "Oil", subcategoryId: "s1", subcategoryName: "Gear oil",
  productId: "p1", productName: "MT-1", productIdentifier: "85W-140", variable: true, baseUnit: "L",
  unitId: "u1", unitName: "Liter", toBaseUnit: 1000, quantity: 1000, lines: 1, documents: 1, amount: 500,
  ...o
});

describe("report utils", () => {
  it("shows loose litres as litres and other sizes as packs", () => {
    expect(sizeQuantity(row({ quantity: 12500 }))).toBe("12.5 L");
    expect(sizeQuantity(row({ unitName: "Pail", toBaseUnit: 30000, quantity: 90000 }))).toBe("3 × Pail");
    expect(sizeQuantity(row({ variable: false, unitName: "Bottle", quantity: 4000 }))).toBe("4 × Bottle");
  });

  it("groups subcategory → product → size, biggest first", () => {
    const g = groupRows([
      row({ amount: 100 }),
      row({ unitId: "u2", unitName: "Pail", toBaseUnit: 30000, amount: 900 }),
      row({ subcategoryId: "s2", subcategoryName: "Filters", productId: "p2", productName: "Oil filter", amount: 300 })
    ]);
    expect(g.map((s) => s.subcategoryName)).toEqual(["Gear oil", "Filters"]);
    expect(g[0].amount).toBe(1000);
    expect(g[0].products[0].sizes.map((s) => s.unitName)).toEqual(["Pail", "Liter"]);
  });

  it("filters on every word across names", () => {
    const rows = [row({}), row({ productId: "p2", productName: "Oil filter", subcategoryName: "Filters" })];
    expect(filterRows(rows, "mt 140")).toHaveLength(1);
    expect(filterRows(rows, "filter")).toHaveLength(1);
    expect(filterRows(rows, "")).toHaveLength(2);
  });

  it("knows presets from dates", () => {
    const now = new Date(2026, 11, 18);
    expect(presetRange("lastMonth", now)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(presetRange("month", now)).toEqual({ from: "2026-12-01", to: "2026-12-18" });
    expect(presetOf("2026-12-12", "2026-12-18", now)).toBe("7d");
    expect(presetOf("2026-12-02", "2026-12-18", now)).toBeNull();
  });
});

describe("documentLines", () => {
  it("numbers sizes, names a product once and closes each group with a subtotal", async () => {
    const { documentLines } = await import("./report");
    const lines = documentLines([
      row({ amount: 100, quantity: 2500 }),
      row({ unitId: "u2", unitName: "Pail", toBaseUnit: 30000, quantity: 60000, amount: 900 })
    ]);
    expect(lines.map((l) => l.kind)).toEqual(["group", "item", "item", "subtotal"]);
    expect(lines[1]).toMatchObject({ no: 1, product: "MT-1", size: "Pail", quantity: 2, unit: "Pail" });
    expect(lines[2]).toMatchObject({ no: 2, product: null, quantity: 2.5, unit: "L" });
    expect(lines[3]).toMatchObject({ amount: 1000, lines: 2 });
  });
});
