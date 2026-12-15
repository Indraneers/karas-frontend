import { describe, expect, it } from "vitest";
import { makeProduct, makeUnit } from "@/test/fixtures";
import { allowsPart, amountLabel, cleanAmount, fromBase, fromPacks, hasBaseBox, parseAmount, sizeLabel, toBase, toPacks } from "./amount";

const oil = makeProduct({ variable: true, baseUnit: "L" });
const bottle4 = makeUnit({ toBaseUnit: 4000, product: oil });
const drum = makeUnit({ name: "Drum", toBaseUnit: 208000, product: oil });
const piece = makeUnit({ name: "PCS", toBaseUnit: 1000 });

describe("restock amounts", () => {
  it("gives the same stock whether bottles or litres are typed", () => {
    expect(fromPacks(12, bottle4)).toBe(48000);
    expect(fromBase(48)).toBe(48000);
    expect(toPacks(48000, bottle4)).toBe(12);
    expect(toBase(48000)).toBe(48);
  });

  it("rounds, so no litre entry loses a thousandth", () => {
    for (let raw = 1; raw <= 50000; raw++) expect(fromBase(raw / 1000)).toBe(raw);
  });

  it("writes part of a pack in litres, never as 0", () => {
    expect(amountLabel(1000, drum)).toBe("1 L");
    expect(amountLabel(416000, drum)).toBe("2");
    expect(amountLabel(-9200, bottle4)).toBe("−9.2 L");
    expect(amountLabel(5000, piece)).toBe("5");
  });

  it("handles part of a drum", () => {
    expect(fromPacks(0.5, drum)).toBe(104000);
    expect(allowsPart(drum)).toBe(true);
    expect(allowsPart(piece)).toBe(false);
  });

  it("treats a pack size of 0 as 1", () => {
    const broken = makeUnit({ toBaseUnit: 0, product: oil });
    expect(fromPacks(3, broken)).toBe(3000);
    expect(toPacks(3000, broken)).toBe(3);
  });

  it("shows the second box only when a pack isn't 1", () => {
    expect(hasBaseBox(bottle4)).toBe(true);
    expect(hasBaseBox(piece)).toBe(false);
    expect(sizeLabel(bottle4)).toBe("Bottle · 4 L");
    expect(sizeLabel(piece)).toBe("Pcs");
  });

  it("reads Khmer digits and commas, and refuses the rest", () => {
    expect(cleanAmount("១២", false)).toBe("12");
    expect(cleanAmount("1,5", true)).toBe("1.5");
    expect(cleanAmount("1.5", false)).toBeNull();
    expect(cleanAmount("-3", true)).toBeNull();
    expect(cleanAmount("12a", true)).toBeNull();
    expect(parseAmount("")).toBeNull();
    expect(parseAmount(".")).toBeNull();
    expect(parseAmount("0")).toBe(0);
  });
});
