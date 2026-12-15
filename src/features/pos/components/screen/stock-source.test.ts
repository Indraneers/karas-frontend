import { describe, expect, it } from "vitest";
import { makeItem, makeProduct, makeUnit } from "@/test/fixtures";
import { convertPosStoreToSaleRequestDto } from "@/features/pos/utils/pos";
import { usePosStore } from "@/features/pos/store/pos";
import { PaymentType, StatusEnum } from "@/features/sale/types/sale";
import { isLoose, sourcesFor } from "./stock-source";

const oil = makeProduct({ id: "oil", variable: true, baseUnit: "L" });
const litre = makeUnit({ id: "l", name: "Liter", product: oil });
const pail = makeUnit({ id: "p", name: "Pail", toBaseUnit: 30000, product: oil });
const drum = makeUnit({ id: "d", name: "Drum", toBaseUnit: 208000, product: oil });

describe("where loose litres come from", () => {
  it("asks only for loose litres, not for sealed bottles", () => {
    expect(isLoose(litre)).toBe(true);
    expect(isLoose(makeUnit({ name: " Litter " }))).toBe(true);
    expect(isLoose(makeUnit({ name: "Small Bottle" }))).toBe(false);
    expect(isLoose(drum)).toBe(false);
  });

  it("offers bigger sizes of the same product, never a drum without its litres saved", () => {
    const unsized = makeUnit({ id: "x", name: "Drum", toBaseUnit: 1000, product: oil });
    const other = makeUnit({ id: "o", toBaseUnit: 208000, product: makeProduct({ id: "other" }) });
    expect(sourcesFor(litre, [drum, litre, unsized, other, pail]).map((u) => u.id)).toEqual(["p", "d"]);
  });

  it("sends the drum only when it was picked", () => {
    const state = { ...usePosStore.getState(), items: [makeItem({ unit: litre, stockUnit: drum }), makeItem({ unit: litre, stockUnit: null })] };
    const { items } = convertPosStoreToSaleRequestDto(state, StatusEnum.PAID, PaymentType.CASH, "u");
    expect(items[0]).toMatchObject({ unitId: "l", stockUnitId: "d" });
    expect(items[1]).not.toHaveProperty("stockUnitId");
  });
});
