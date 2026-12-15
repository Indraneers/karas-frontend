import { Unit } from "@/features/unit/types/unit";
import { sizeLabel } from "@/features/restock/utils/amount";

/**
 * The server ranks by product, so "protech big bottle" can start with a carton.
 * Sizes that contain every typed word go first; the rest keep their order.
 */
export function fullMatchesFirst(units: Unit[], q: string): Unit[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const full = (u: Unit) => {
    const text = `${ u.product.name } ${ u.product.identifier ?? "" } ${ sizeLabel(u) }`.toLowerCase();
    return words.every((w) => text.includes(w));
  };
  return [...units.filter(full), ...units.filter((u) => !full(u))];
}
