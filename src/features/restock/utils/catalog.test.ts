import { describe, expect, it } from "vitest";
import { makeProduct, makeUnit } from "@/test/fixtures";
import { groupByProduct, holdsStock, searchUnits } from "./catalog";

const oil = makeProduct({ id: "a", name: "Protech R-1 5W-30", identifier: "" });
const filter = makeProduct({ id: "f", name: "Oil Filter C-110", identifier: "90915" });
const units = [
  makeUnit({ id: "drum", name: "Drum", toBaseUnit: 208000, product: oil }),
  makeUnit({ id: "filter", name: "PCS", product: filter }),
  makeUnit({ id: "one", toBaseUnit: 1000, product: oil })
];

describe("restock catalog", () => {
  it("puts a product's sizes on one row, smallest first, keeping product order", () => {
    expect(groupByProduct(units).map((r) => [r.id, r.units.map((u) => u.id)])).toEqual([
      ["a", ["one", "drum"]],
      ["f", ["filter"]]
    ]);
  });

  it("finds names without dashes or spaces, in any word order", () => {
    const ids = (q: string) => searchUnits(units, q).map((u) => u.id);
    expect(ids("5w30")).toEqual(["drum", "one"]);
    expect(ids("drum r1")).toEqual(["drum"]);
    expect(ids("90915")).toEqual(["filter"]);
    expect(ids("")).toHaveLength(3);
    expect(ids("brake")).toEqual([]);
  });

  it("leaves out charges that never sit on a shelf", () => {
    expect(holdsStock({ category: "Passenger Lubricant" })).toBe(true);
    expect(holdsStock({ category: "Delivery" })).toBe(false);
    expect(holdsStock({ category: "SERVICE CHARGE" })).toBe(false);
    expect(holdsStock({ category: " other charge " })).toBe(false);
  });
});
