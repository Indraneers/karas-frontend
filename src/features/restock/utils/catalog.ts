import { getUnits } from "@/features/unit/api/unit";
import { Unit } from "@/features/unit/types/unit";
import { sizeLabel } from "./amount";

/**
 * Every size of every product, best sellers first. The whole list is a few
 * hundred rows, so it is loaded once and searched on the device: results
 * appear as you type, even on slow shop wifi.
 */
export async function loadUnits(): Promise<Unit[]> {
  const all: Unit[] = [];
  for (let page = 0; ; page++) {
    const p = await getUnits({ page, size: 500, sort: "popular" });
    all.push(...(p.content as unknown as Unit[]));
    if (p.last || p.content.length === 0) return all.filter(holdsStock);
  }
}

/**
 * Categories that are charges sold through the POS, not things on a shelf:
 * they never come in, so their "stock" only goes down. The catalogue has no
 * flag for this (no column, colour or unit that tells them apart), so it is
 * this list of names. Add a name here if a new charge shows up in Restock.
 */
export const NOT_STOCKED_CATEGORIES = ["Delivery", "Other Charge", "Service Charge"];

const notStocked = new Set(NOT_STOCKED_CATEGORIES.map((n) => n.toLowerCase()));

/** False for delivery fees, service charges and the like. */
export const holdsStock = (u: Pick<Unit, "category">) => !notStocked.has((u.category ?? "").trim().toLowerCase());

export interface ProductRow {
  id: string;
  name: string;
  sub: string;
  img: string;
  units: Unit[];
}

/** One row per product with its sizes side by side, smallest first. */
export function groupByProduct(units: Unit[]): ProductRow[] {
  const rows = new Map<string, ProductRow>();
  for (const u of units) {
    const id = u.product.id ?? u.id;
    const row = rows.get(id) ?? { id, name: u.product.name, sub: u.product.identifier || u.subcategory, img: "", units: [] };
    row.img ||= u.img;
    row.units.push(u);
    rows.set(id, row);
  }
  for (const r of rows.values()) r.units.sort((a, b) => a.toBaseUnit - b.toBaseUnit || a.name.localeCompare(b.name) || a.price - b.price || a.id.localeCompare(b.id));
  return [...rows.values()];
}

/** Some products have several sizes with the same name; only the price tells them apart. */
export function sharesName(unit: Unit, units: Unit[]): boolean {
  return units.some((u) => u.id !== unit.id && u.product.id === unit.product.id && sizeLabel(u) === sizeLabel(unit));
}

const squash = (s: string) => s.toLowerCase().replace(/[\s\-/._]/g, "");

/** Every word must be somewhere; "5w30" finds "5W-30". */
export function searchUnits(units: Unit[], q: string): Unit[] {
  const words = q.split(/\s+/).map(squash).filter(Boolean);
  if (words.length === 0) return units;
  return units.filter((u) => {
    const hay = squash([u.product.name, u.product.identifier, u.name, u.subcategory, u.category].filter(Boolean).join(" "));
    return words.every((w) => hay.includes(w));
  });
}
