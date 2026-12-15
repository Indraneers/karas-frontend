import { beforeEach, describe, expect, it } from "vitest";
import { makeUnit } from "@/test/fixtures";
import { StockUpdate } from "../types/stock-update.enum";
import { stockAfter, toItems, useRestockDraft } from "./restock-draft";

const bottle = makeUnit({ id: "b", toBaseUnit: 4000, quantity: -8000 });
const piece = makeUnit({ id: "p", toBaseUnit: 1000, quantity: 5000 });
const s = () => useRestockDraft.getState();

describe("restock draft", () => {
  beforeEach(() => {
    useRestockDraft.setState({ mode: "in", lines: { in: [], out: [], count: [] } });
  });

  it("adds one per tap, but opening a line from the keyboard keeps its amount", () => {
    s().tap(bottle);
    s().tap(bottle);
    s().open(bottle);
    expect(s().lines.in).toEqual([{ unit: bottle, raw: 8000 }]);
  });

  it("starts a count blank and keeps each mode's list apart", () => {
    s().tap(bottle);
    s().setMode("count");
    s().tap(piece);
    s().tap(piece);
    expect(s().lines.count).toEqual([{ unit: piece, raw: null }]);
    expect(s().lines.in).toHaveLength(1);
  });

  it("sends a delivery and a loss as they were typed, skipping blanks", () => {
    const lines = [{ unit: bottle, raw: 48000 }, { unit: piece, raw: null }];
    expect(toItems(lines, "in", StockUpdate.LOST)).toEqual([{ unitId: "b", quantity: 48000, status: StockUpdate.RESTOCK }]);
    expect(toItems(lines, "out", StockUpdate.LOST)).toEqual([{ unitId: "b", quantity: 48000, status: StockUpdate.LOST }]);
  });

  it("sends a count as the number on the shelf, zero included", () => {
    const lines = [{ unit: bottle, raw: 12000 }, { unit: piece, raw: 0 }];
    expect(toItems(lines, "count", StockUpdate.LOST)).toEqual([
      { unitId: "b", quantity: 12000, status: StockUpdate.COUNT },
      { unitId: "p", quantity: 0, status: StockUpdate.COUNT }
    ]);
  });

  it("keeps a list's request id until it is renewed, one per mode", () => {
    const before = { ...s().requestIds };
    s().tap(bottle);
    expect(s().requestIds).toEqual(before);
    s().renewRequestId("in");
    expect(s().requestIds.in).not.toBe(before.in);
    expect(s().requestIds.out).toBe(before.out);
  });

  it("shows stock after saving", () => {
    expect(stockAfter({ unit: piece, raw: 2000 }, "in", 5000)).toBe(7000);
    expect(stockAfter({ unit: piece, raw: 2000 }, "out", 5000)).toBe(3000);
    expect(stockAfter({ unit: piece, raw: 2000 }, "count", 5000)).toBe(2000);
    expect(stockAfter({ unit: piece, raw: null }, "count", 5000)).toBe(5000);
  });
});
