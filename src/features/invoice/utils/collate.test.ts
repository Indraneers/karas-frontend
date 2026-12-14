import { describe, expect, it } from "vitest";
import { makeItem, makeProduct, makeUnit } from "@/test/fixtures";
import { collateUnitItem } from "./collate";

const bulkOil = makeProduct({ id: "bulk-oil", variable: true, baseUnit: "L" });
const litre = makeUnit({ id: "litre", product: bulkOil });
const halfLitre = makeUnit({ id: "half-litre", product: bulkOil, toBaseUnit: 500 });

describe("collateUnitItem", () => {
  it("merges variable items of the same product, price and discount", () => {
    const items = [
      makeItem({ id: "a", unit: litre, price: 400, quantity: 1500 }),
      makeItem({ id: "b", unit: halfLitre, price: 400, quantity: 500 }),
    ];

    const collated = collateUnitItem(items);

    expect(collated).toHaveLength(1);
    expect(collated[0].quantity).toBe(2000);
  });

  it("keeps lines apart when price or discount differ", () => {
    const items = [
      makeItem({ id: "a", unit: litre, price: 400, quantity: 1000 }),
      makeItem({ id: "b", unit: litre, price: 450, quantity: 1000 }),
      makeItem({ id: "c", unit: litre, price: 400, discount: 50, quantity: 1000 }),
    ];

    expect(collateUnitItem(items)).toHaveLength(3);
  });

  it("never merges discrete items", () => {
    const items = [makeItem({ id: "a" }), makeItem({ id: "b" })];
    expect(collateUnitItem(items)).toHaveLength(2);
  });

  it("does not mutate the sale's items, so re-rendering an invoice is stable", () => {
    const items = [
      makeItem({ id: "a", unit: litre, price: 400, quantity: 1500 }),
      makeItem({ id: "b", unit: litre, price: 400, quantity: 500 }),
    ];

    collateUnitItem(items);
    const second = collateUnitItem(items);

    expect(items[0].quantity).toBe(1500);
    expect(second[0].quantity).toBe(2000);
  });
});
