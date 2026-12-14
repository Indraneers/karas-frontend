import { Unit } from "../types/unit";
import { convertVariableQuantityToDiscreteQuantity } from "../util/convert";

/** At or below this many packs a unit counts as running low. */
export const LOW_STOCK = 3;

export type StockLevel = "out" | "low" | "ok";

/** Whole packs on the shelf (bottles, cans, pieces). */
export function packsOf(u: Pick<Unit, "quantity" | "toBaseUnit">): number {
  return convertVariableQuantityToDiscreteQuantity(u.quantity, u.toBaseUnit);
}

export function stockLevel(u: Pick<Unit, "quantity" | "toBaseUnit">): StockLevel {
  const n = packsOf(u);
  return n <= 0 ? "out" : n <= LOW_STOCK ? "low" : "ok";
}

/** Price of one pack in cents: variable products store price per base unit. */
export function packPrice(u: Pick<Unit, "price" | "toBaseUnit" | "product">): number {
  return u.product.variable ? Math.round((u.price * u.toBaseUnit) / 1000) : u.price;
}

export function summarize(units: Unit[]) {
  let low = 0, out = 0, value = 0;
  for (const u of units) {
    const level = stockLevel(u);
    if (level === "low") low++;
    if (level === "out") out++;
    const n = packsOf(u);
    if (n > 0) value += packPrice(u) * n;
  }
  return { count: units.length, low, out, value };
}
