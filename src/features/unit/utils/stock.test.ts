import { describe, expect, it } from "vitest";
import { makeProduct, makeUnit } from "@/test/fixtures";
import { LOW_STOCK, packPrice, packsOf, stockLevel, summarize } from "./stock";

// quantity is stored in base thousandths: a 1 L bottle (toBaseUnit 1000) with quantity 5000 is 5 bottles.
const bottles = (n: number, extra = {}) => makeUnit({ quantity: n * 1000, toBaseUnit: 1000, ...extra });

describe("packsOf", () => {
  it("counts whole packs from base quantity", () => {
    expect(packsOf(bottles(5))).toBe(5);
    expect(packsOf(makeUnit({ quantity: 20000, toBaseUnit: 4000 }))).toBe(5); // 4 L jugs
  });

  it("keeps a part-used pack for oil sold by the litre", () => {
    expect(packsOf(makeUnit({ quantity: 2500, toBaseUnit: 1000 }))).toBe(2.5);
  });

  it("keeps negative stock (sold before restock is allowed)", () => {
    expect(packsOf(bottles(-2))).toBe(-2);
  });
});

describe("stockLevel", () => {
  it.each([
    [-1, "out"],
    [0, "out"],
    [1, "low"],
    [LOW_STOCK, "low"],
    [LOW_STOCK + 1, "ok"],
    [40, "ok"],
  ] as const)("%d packs is %s", (n, level) => {
    expect(stockLevel(bottles(n))).toBe(level);
  });

  it("a part pack under one is still low, not out", () => {
    expect(stockLevel(makeUnit({ quantity: 500, toBaseUnit: 1000 }))).toBe("low");
  });
});

describe("packPrice", () => {
  it("is the price as is for products sold by count", () => {
    expect(packPrice(makeUnit({ price: 2099, toBaseUnit: 1000, product: makeProduct({ variable: false }) }))).toBe(2099);
  });

  it("multiplies the per-litre price by the pack size for oil sold by volume", () => {
    // $12.41 a litre, 25 L drum
    expect(packPrice(makeUnit({ price: 1241, toBaseUnit: 25000, product: makeProduct({ variable: true }) }))).toBe(31025);
  });

  it("rounds to whole cents", () => {
    expect(packPrice(makeUnit({ price: 333.3333, toBaseUnit: 3000, product: makeProduct({ variable: true }) }))).toBe(1000);
  });
});

describe("summarize", () => {
  it("counts low and out and values only what is on the shelf", () => {
    const units = [
      bottles(10, { price: 500 }), // ok: $50
      bottles(2, { price: 1000 }), // low: $20
      bottles(0, { price: 9999 }), // out: nothing
      bottles(-3, { price: 9999 }), // out, negative: must not subtract value
    ];
    expect(summarize(units)).toEqual({ count: 4, low: 1, out: 2, value: 5000 + 2000 });
  });

  it("is all zeros for an empty shop", () => {
    expect(summarize([])).toEqual({ count: 0, low: 0, out: 0, value: 0 });
  });
});
