import { describe, expect, it } from "vitest";
import { makeItem, makeProduct, makeUnit } from "@/test/fixtures";
import {
  convertBaseQuantityToDisplayQuantity,
  convertBaseQuantityToQuantity,
  convertDiscreteQuantityToVariableQuantity,
  convertDisplayQuantityToVariableQuantity,
  convertVariableQuantityToDiscreteQuantity,
  convertVariableQuantityToDisplayQuantity,
  getQuantity,
  getQuantityFromItem,
} from "./convert";

describe("unit quantity conversion", () => {
  it("converts discrete counts to raw quantity using the unit's base factor", () => {
    expect(convertDiscreteQuantityToVariableQuantity(3, 1000)).toBe(3000);
    expect(convertDiscreteQuantityToVariableQuantity("2", 12000)).toBe(24000);
    expect(convertDiscreteQuantityToVariableQuantity(0, 1000)).toBe(0);
  });

  it("falls back to a factor of 1000 when the unit has no base factor", () => {
    expect(convertDiscreteQuantityToVariableQuantity(2, 0)).toBe(2000);
  });

  it("converts raw quantity back to a discrete count, truncating to 3 decimals", () => {
    expect(convertVariableQuantityToDiscreteQuantity(3000, 1000)).toBe(3);
    expect(convertVariableQuantityToDiscreteQuantity(24000, 12000)).toBe(2);
    expect(convertVariableQuantityToDiscreteQuantity(1000, 3000)).toBe(0.333);
  });

  it("converts variable (measured) quantities between display and raw", () => {
    expect(convertDisplayQuantityToVariableQuantity("1.5")).toBe(1500);
    expect(convertVariableQuantityToDisplayQuantity(2500)).toBe(2.5);
    expect(convertVariableQuantityToDisplayQuantity("1234")).toBe(1.234);
    expect(convertBaseQuantityToDisplayQuantity(2500)).toBe(2.5);
  });

  it("converts base quantity to unit quantity", () => {
    expect(convertBaseQuantityToQuantity(1000, 2500)).toBe(2.5);
    expect(convertBaseQuantityToQuantity(12000, 24000)).toBe(2);
  });

  it("uses the variable path for variable products or units without a factor", () => {
    expect(getQuantity(2500, 1000, true)).toBe(2.5);
    expect(getQuantity(2500, undefined, false)).toBe(2.5);
    expect(getQuantity(24000, 12000, false)).toBe(2);
  });

  it("derives the item quantity from its unit and product", () => {
    const discrete = makeItem({ quantity: 24000, unit: makeUnit({ toBaseUnit: 12000 }) });
    expect(getQuantityFromItem(discrete)).toBe(2);

    const variable = makeItem({
      quantity: 1750,
      unit: makeUnit({ toBaseUnit: 1000, product: makeProduct({ variable: true, baseUnit: "L" }) }),
    });
    expect(getQuantityFromItem(variable)).toBe(1.75);
  });
});
