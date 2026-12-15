import { describe, expect, it } from "vitest";
import { makeItem, makeProduct, makeUnit } from "@/test/fixtures";
import { calculateUnitItemTotalCost } from "@/features/sale/utils/sale";
import { Item } from "@/features/sale/types/item";
import { countOf, oneLabel, priceOf, sellByOf, withCount, withOff, withPrice, withSellBy } from "./sell-by";

const oil = makeProduct({ variable: true, baseUnit: "L" });
const big = makeUnit({ name: "Big Bottle", toBaseUnit: 4000, price: 1800, product: oil });
/** Priced by the pack: $850 a drum. */
const drum = makeUnit({ name: "Drum", toBaseUnit: 208000, price: 85000, product: makeProduct({ baseUnit: "L" }) });
const line = (unit: typeof big, over: Partial<Item> = {}) =>
  makeItem({ unit, price: unit.price, quantity: unit.toBaseUnit, ...over });
const total = (i: Item) => calculateUnitItemTotalCost(i.price, i.discount, i);

describe("selling a size or its litres", () => {
  it("keeps the number and changes what it counts", () => {
    const three = withCount(line(big), 3);
    const litres = withSellBy(three, "base");
    expect([three.quantity, litres.quantity]).toEqual([12000, 3000]);
    expect([priceOf(three), priceOf(litres)]).toEqual([7200, 1800]);
    expect(oneLabel(litres)).toBe("1 L");
    expect(withSellBy(litres, "pack").quantity).toBe(12000);
  });

  it("litres out of a drum priced whole cost exactly their share", () => {
    const litre = withSellBy(line(drum), "base");
    expect(litre.quantity).toBe(1000);
    expect(priceOf(litre)).toBe(409);
    expect(total(litre)).toBe(409);
    const priced = withPrice(withCount(litre, 10), 450);
    expect(priceOf(priced)).toBe(450);
    expect(total(priced)).toBe(4500);
  });

  it("takes the off amount per litre too, never above the price", () => {
    const litre = withSellBy(line(drum), "base");
    expect(total(withOff(withPrice(litre, 500), 100))).toBe(400);
    expect(total(withOff(withPrice(litre, 500), 900))).toBe(0);
  });

  it("2.5 bottles stay bottles while being typed", () => {
    const i = withCount(line(big), 2.5);
    expect(sellByOf(i)).toBe("pack");
    expect(countOf(i)).toBe(2.5);
  });

  it("reads a saved sale by its quantity", () => {
    expect(sellByOf(line(big, { quantity: 8000 }))).toBe("pack");
    expect(sellByOf(line(big, { quantity: 3000 }))).toBe("base");
    expect(sellByOf(line(makeUnit({ toBaseUnit: 0 }), { quantity: 1000 }))).toBe("pack");
  });
});
