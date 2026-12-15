import { Item } from "@/features/sale/types/item";
import { calculateUnitItemTotalCost } from "@/features/sale/utils/sale";

const amount = (i: Item) => calculateUnitItemTotalCost(i.price, i.discount, i);

/**
 * Oil at the same price prints as one row: 8 L + 2 L is 10 L. Other products keep a row
 * each, and so do lines whose cents would round differently together than apart.
 */
export function collateUnitItem(items: Item[]): Item[] {
  return items.reduce((result: Item[], curr) => {
    const at = result.findIndex(
      (i) =>
        i.unit.product.variable
        && i.unit.product.id === curr.unit.product.id
        && i.price === curr.price
        && i.discount === curr.discount
    );
    const merged = at < 0 ? null : { ...result[at], quantity: result[at].quantity + curr.quantity };
    if (merged && amount(merged) === amount(result[at]) + amount(curr)) result[at] = merged;
    else result.push({ ...curr });
    return result;
  }, []);
}
