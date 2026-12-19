import { addDays, endOfMonth, endOfYear, format, startOfMonth, startOfYear, subMonths, type Locale } from "date-fns";
import { Bucket, ReportRow, ReportScope } from "../types/report";

export const iso = (d: Date) => format(d, "yyyy-MM-dd");

export type Preset = "today" | "7d" | "month" | "lastMonth" | "30d" | "year";

export const PRESETS: { id: Preset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "month", label: "This month" },
  { id: "lastMonth", label: "Last month" },
  { id: "30d", label: "30 days" },
  { id: "year", label: "This year" }
];

export function presetRange(p: Preset, now = new Date()): { from: string; to: string } {
  switch (p) {
  case "today": return { from: iso(now), to: iso(now) };
  case "7d": return { from: iso(addDays(now, -6)), to: iso(now) };
  case "30d": return { from: iso(addDays(now, -29)), to: iso(now) };
  case "month": return { from: iso(startOfMonth(now)), to: iso(now) };
  case "lastMonth": {
    const m = subMonths(now, 1);
    return { from: iso(startOfMonth(m)), to: iso(endOfMonth(m)) };
  }
  case "year": return { from: iso(startOfYear(now)), to: iso(endOfYear(now) < now ? endOfYear(now) : now) };
  }
}

export function presetOf(from: string, to: string, now = new Date()): Preset | null {
  return PRESETS.find((p) => {
    const r = presetRange(p.id, now);
    return r.from === from && r.to === to;
  })?.id ?? null;
}

/** "L" for oils; pieces when the product has no base unit. */
export function baseLabel(row: Pick<ReportRow, "baseUnit">) {
  const b = (row.baseUnit ?? "").trim();
  return !b || /^(qty|pcs?|service)$/i.test(b) ? "pcs" : b;
}

const num = (n: number) => (Number.isInteger(n) ? n.toLocaleString("en-US") : n.toLocaleString("en-US", { maximumFractionDigits: 2 }));

/** Loose litres: "12.5 L". Any other size: packs, "3 × Pail". */
export function sizeQuantity(row: ReportRow) {
  const per = row.toBaseUnit || 1000;
  const loose = row.variable && per === 1000;
  if (loose) return `${ num(row.quantity / 1000) } ${ baseLabel(row) }`;
  return `${ num(row.quantity / per) } × ${ row.unitName }`;
}

/** Packs as a plain number, for spreadsheets. Loose litres are litres. */
export function sizeCount(row: ReportRow) {
  return row.quantity / (row.toBaseUnit || 1000);
}

export interface ProductGroup {
  productId: string;
  productName: string;
  identifier: string | null;
  baseUnit: string;
  amount: number;
  quantity: number;
  lines: number;
  sizes: ReportRow[];
}

export interface SubcategoryGroup {
  subcategoryId: string;
  subcategoryName: string;
  categoryId: string;
  categoryName: string;
  amount: number;
  lines: number;
  products: ProductGroup[];
}

/** Subcategory → product → size, each level biggest first. */
export function groupRows(rows: ReportRow[]): SubcategoryGroup[] {
  const subs = new Map<string, SubcategoryGroup>();
  for (const r of rows) {
    let s = subs.get(r.subcategoryId);
    if (!s) {
      s = { subcategoryId: r.subcategoryId, subcategoryName: r.subcategoryName, categoryId: r.categoryId, categoryName: r.categoryName, amount: 0, lines: 0, products: [] };
      subs.set(r.subcategoryId, s);
    }
    let p = s.products.find((x) => x.productId === r.productId);
    if (!p) {
      p = { productId: r.productId, productName: r.productName, identifier: r.productIdentifier, baseUnit: baseLabel(r), amount: 0, quantity: 0, lines: 0, sizes: [] };
      s.products.push(p);
    }
    p.sizes.push(r);
    p.amount += r.amount; p.quantity += r.quantity; p.lines += r.lines;
    s.amount += r.amount; s.lines += r.lines;
  }
  const out = [...subs.values()];
  for (const s of out) {
    s.products.sort((a, b) => b.amount - a.amount);
    for (const p of s.products) p.sizes.sort((a, b) => b.amount - a.amount);
  }
  return out.sort((a, b) => b.amount - a.amount);
}

/** Keeps rows whose product, size, identifier or subcategory match every word. */
export function filterRows(rows: ReportRow[], text: string) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return rows;
  return rows.filter((r) => {
    const hay = `${ r.productName } ${ r.unitName } ${ r.productIdentifier ?? "" } ${ r.subcategoryName } ${ r.categoryName }`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export function scopeKey(s: ReportScope): keyof ReportScope | null {
  return s.unitId ? "unitId" : s.productId ? "productId" : s.subcategoryId ? "subcategoryId" : s.categoryId ? "categoryId" : null;
}

/** The name of what the report is narrowed to, read from its own rows. */
export function scopeName(s: ReportScope, rows: ReportRow[]): string | null {
  const r = rows[0];
  switch (scopeKey(s)) {
  case "unitId": return r ? `${ r.productName } · ${ r.unitName }` : null;
  case "productId": return r?.productName ?? null;
  case "subcategoryId": return r?.subcategoryName ?? null;
  case "categoryId": return r?.categoryName ?? null;
  default: return null;
  }
}

export function bucketLabel(start: string, bucket: Bucket, locale?: { locale: Locale }) {
  const d = new Date(start + "T00:00:00");
  return bucket === "month" ? format(d, "MMM yy", locale) : format(d, "d MMM", locale);
}


/** One printed line of the formal report. */
export type DocLine =
  | { kind: "group"; name: string; category: string }
  | { kind: "item"; no: number; product: string | null; code: string | null; size: string; quantity: number; unit: string; lines: number; amount: number }
  | { kind: "subtotal"; name: string; lines: number; amount: number };

/** Loose litres count in litres; any other size counts in packs of that size. */
export function sizeMeasure(row: ReportRow): { quantity: number; unit: string } {
  const per = row.toBaseUnit || 1000;
  if (row.variable && per === 1000) return { quantity: row.quantity / 1000, unit: baseLabel(row) };
  return { quantity: row.quantity / per, unit: row.unitName };
}

/**
 * The formal report's body, shared by print and Excel: a heading per subcategory,
 * one numbered row per size (the product named on its first size only), then a
 * subtotal.
 */
export function documentLines(rows: ReportRow[]): DocLine[] {
  const out: DocLine[] = [];
  let no = 0;
  for (const g of groupRows(rows)) {
    out.push({ kind: "group", name: g.subcategoryName, category: g.categoryName });
    for (const p of g.products) {
      p.sizes.forEach((s, i) => {
        const m = sizeMeasure(s);
        out.push({
          kind: "item", no: ++no,
          product: i === 0 ? p.productName : null,
          code: i === 0 ? p.identifier : null,
          size: s.unitName, quantity: m.quantity, unit: m.unit, lines: s.lines, amount: s.amount
        });
      });
    }
    out.push({ kind: "subtotal", name: g.subcategoryName, lines: g.lines, amount: g.amount });
  }
  return out;
}

export const formatQty = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
