import { Item, SellBy } from "@/features/sale/types/item";
import { baseLabel, hasBaseBox, packSize, sizeLabel, tidy } from "@/features/restock/utils/amount";

/*
 * A cart line counts either the size on the shelf (2 bottles) or the base unit
 * (3 L). Only the counting differs: stock is always raw thousandths, and the
 * price is always saved per base unit (variable products) or per pack (the rest).
 */

/** How a line counts. Saved sales don't say, so anything but whole packs reads as litres. */
export function sellByOf(item: Item): SellBy {
  if (!hasBaseBox(item.unit)) return "pack";
  return item.by ?? (item.quantity % packSize(item.unit) === 0 ? "pack" : "base");
}

/** Raw quantity of one: one bottle, or one litre. */
export const stepOf = (item: Item) => (sellByOf(item) === "base" ? 1000 : packSize(item.unit));

/** Saved price × this = the price of one. */
const factorOf = (item: Item) => stepOf(item) / (item.unit.product.variable ? 1000 : packSize(item.unit));

const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;
const eachOf = (saved: number, item: Item) => Math.round(saved * factorOf(item));
// Keeps parts of a cent: $25.50 for 4 L is 637.5 cents a litre. The line total rounds once.
const fromEach = (cents: number, item: Item) => round(cents / factorOf(item), 4);

export const countOf = (item: Item) => round(item.quantity / stepOf(item), 3);
export const priceOf = (item: Item) => eachOf(item.price, item);
export const listPriceOf = (item: Item) => eachOf(item.unit.price, item);
export const offOf = (item: Item) => eachOf(item.discount, item);

/** "Big Bottle · 4 L", or "1 L". */
export const oneLabel = (item: Item) =>
  sellByOf(item) === "base" ? `1 ${ baseLabel(item.unit) }` : sizeLabel(item.unit);

/** What a price is for: "Big Bottle" or "L". */
export const perLabel = (item: Item) =>
  sellByOf(item) === "base" ? baseLabel(item.unit) : tidy(item.unit.name);

// `by` is written down here, or typing 2.5 bottles would turn the line into 10 L.
export const withCount = (item: Item, count: number): Item =>
  ({ ...item, by: sellByOf(item), quantity: Math.max(1, Math.round(count * stepOf(item))) });

/** The number stays and what it counts changes: 3 bottles → 3 L. */
export const withSellBy = (item: Item, by: SellBy): Item => {
  const next = { ...item, by };
  return withCount(next, countOf(item));
};

export function withPrice(item: Item, cents: number): Item {
  const price = fromEach(cents, item);
  return { ...item, price, discount: cents > 0 ? Math.min(item.discount, price) : item.discount };
}

export const withOff = (item: Item, cents: number): Item =>
  ({ ...item, discount: Math.min(fromEach(cents, item), item.price) });
