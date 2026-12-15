import { Unit } from "@/features/unit/types/unit";

/**
 * Stock is stored as a whole number of thousandths of the base unit ("raw"):
 * a 4 L bottle is 4000, a single piece is 1000. People type packs (12 bottles)
 * or the base unit (48 L); both become the same raw number, always rounded.
 */
type Sized = Pick<Unit, "toBaseUnit">;

/** Raw size of one pack. A few units have 0 saved; the POS treats those as 1. */
export const packSize = (u: Sized) => u.toBaseUnit || 1000;

export const fromPacks = (packs: number, u: Sized) => Math.round(packs * packSize(u));
export const toPacks = (raw: number, u: Sized) => round3(raw / packSize(u));
export const fromBase = (base: number) => Math.round(base * 1000);
export const toBase = (raw: number) => round3(raw / 1000);

const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** A pack of exactly 1 (a piece, a 1 L bottle) needs only one box. */
export const hasBaseBox = (u: Sized) => packSize(u) !== 1000;

/** Only things sold by measure can be part of a pack (half a drum). */
export const allowsPart = (u: Pick<Unit, "toBaseUnit" | "product">) => u.product.variable || hasBaseBox(u);

export const baseLabel = (u: Pick<Unit, "product">) => u.product.baseUnit || "L";

/** "Bottle · 4 L", or just "Set" when the pack is a single piece. */
export function sizeLabel(u: Unit) {
  const name = tidy(u.name);
  if (!u.product.variable && !hasBaseBox(u)) return name;
  return `${ name } · ${ toBase(packSize(u)) } ${ baseLabel(u) }`;
}

/** Whole packs as a plain number, anything else in litres: "2", but "3 L" out of a drum. */
export function amountLabel(raw: number, u: Unit) {
  const whole = raw % packSize(u) === 0 || !hasBaseBox(u);
  return (whole ? String(toPacks(raw, u)) : `${ toBase(raw) } ${ baseLabel(u) }`).replace("-", "−");
}

/** "PCS" / "  SET " → "Pcs" / "Set". */
export function tidy(name: string) {
  const t = name.trim();
  return t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t;
}

/**
 * What was typed, cleaned up, or null if it can't be a quantity.
 * Takes Khmer digits (១២) and a comma as the decimal point.
 */
export function cleanAmount(text: string, decimals: boolean): string | null {
  const t = text
    .replace(/[០-៩]/g, (d) => String(d.charCodeAt(0) - 0x17e0))
    .replace(",", ".")
    .trim();
  return (decimals ? /^\d{0,6}(\.\d{0,3})?$/ : /^\d{0,6}$/).test(t) ? t : null;
}

/** null while the box is empty or holds only a dot. */
export function parseAmount(text: string): number | null {
  return /\d/.test(text) ? Number(text) : null;
}
