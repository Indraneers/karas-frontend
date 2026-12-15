import { expect, it } from "vitest";
import { makeProduct, makeUnit } from "@/test/fixtures";
import { fullMatchesFirst } from "./search";

it("puts the size that was typed first, and drops nothing", () => {
  const product = makeProduct({ name: "PROTECH F-1", identifier: "", variable: true, baseUnit: "L" });
  const unit = (id: string, toBaseUnit = 1000) => makeUnit({ id, name: id, toBaseUnit, product });
  const units = [unit("Carton"), unit("Small Bottle"), unit("Big Bottle", 4000)];
  const order = (q: string) => fullMatchesFirst(units, q).map((u) => u.id);
  expect(order("protech big bottle")).toEqual(["Big Bottle", "Carton", "Small Bottle"]);
  expect(order("protech 4 l")[0]).toBe("Big Bottle");
  expect(order("nothing")).toEqual(["Carton", "Small Bottle", "Big Bottle"]);
});
