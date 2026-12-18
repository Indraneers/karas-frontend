import { formatMoney } from "@/features/currency/utils/currency";
import { getTotal } from "@/features/sale/utils/sale";
import type { Item } from "@/features/sale/types/item";
import type { MaintenanceService } from "@/features/maintenance/types/maintenance-service";
import type { AuditDTO } from "../types/AuditDTO";
import { AuditServiceEnum } from "../types/AuditServiceEnum";

/**
 * Turns an audit row (two raw JSON snapshots) into what a person reads:
 * which record, and "Status  Held → Paid" lines with money, dates and
 * quantities already formatted. Labels and enum values come back in English;
 * the page passes them through tr().
 */

export type AuditVerb = "created" | "deleted" | "paid" | "edited";

export interface AuditChange {
  /** English field label, e.g. "Price". */
  field: string;
  /** The line the change is about, e.g. an item's name. */
  subject?: string;
  before?: string;
  after?: string;
}

export interface AuditSummary {
  verb: AuditVerb;
  /** English noun: "Sale", "Customer"… */
  kind: string;
  /** Invoice number for sales; undefined for records keyed by a UUID. */
  ref?: string;
  /** Where the record lives in the app (not for deleted records). */
  link?: string;
  changes: AuditChange[];
}

type Json = Record<string, unknown>;
type Fmt = { date: (d: Date) => string };

const KIND: Record<AuditServiceEnum, string> = {
  SALE: "Sale",
  CUSTOMER: "Customer",
  VEHICLE: "Vehicle",
  CATEGORY: "Category",
  SUBCATEGORY: "Subcategory",
  PRODUCT: "Product",
  UNIT: "Unit",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ENUMS: Record<string, string> = {
  HOLD: "Held",
  PAID: "Paid",
  CASH: "Cash",
  BANK: "Bank",
  MOTORBIKE: "Motorcycle",
  TUK_TUK: "Tuk-tuk",
  PASSENGER_CAR: "Car",
  COMMERCIAL_VEHICLE: "Truck",
  OTHER: "Other",
};

type Kind = "money" | "date" | "enum" | "km" | "bool" | "name" | "vehicle" | "thousandths" | "photo" | "text";

/** Field → [label, how to show it]. Order is the order shown. */
const FIELDS: [string, string, Kind][] = [
  ["status", "Status", "enum"],
  ["paidAmount", "Amount paid", "money"],
  ["dueAt", "Pay by", "date"],
  ["paymentType", "Payment", "enum"],
  ["discount", "Discount", "money"],
  ["customer", "Customer", "name"],
  ["vehicle", "Vehicle", "vehicle"],
  ["mileage", "Odometer", "km"],
  ["name", "Name", "text"],
  ["contact", "Phone", "text"],
  ["address", "Address", "text"],
  ["plateNumber", "Plate", "text"],
  ["makeAndModel", "Make and model", "text"],
  ["vehicleType", "Type", "enum"],
  ["vinNo", "VIN", "text"],
  ["engineNo", "Engine no.", "text"],
  ["identifier", "Identifier", "text"],
  ["category", "Category", "name"],
  ["subcategory", "Subcategory", "name"],
  ["baseUnit", "Base unit", "text"],
  ["variable", "Sold by volume", "bool"],
  ["price", "Price", "money"],
  ["toBaseUnit", "To Base Unit", "thousandths"],
  ["quantity", "In stock", "thousandths"],
  ["enabled", "Show in new sale", "bool"],
  ["img", "Photo", "photo"],
  ["note", "Note", "text"],
];

/** Never worth a line: keys, timestamps, back-references. */
const SKIP = new Set(["id", "createdAt", "updatedAt", "user", "stockUnit", "unitCount", "subcategoryImg", "items", "maintenance", "product"]);

function parse(v: string | null | undefined): Json | null {
  if (!v) return null;
  try {
    const o = JSON.parse(v);
    return o && typeof o === "object" ? (o as Json) : null;
  } catch {
    return null;
  }
}

function num(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

function trimNum(n: number) {
  return String(Math.round(n * 1000) / 1000);
}

function show(kind: Kind, v: unknown, f: Fmt): string | undefined {
  if (v === null || v === undefined || v === "") return undefined;
  switch (kind) {
    case "money": {
      const n = num(v);
      return n === null ? undefined : formatMoney(n);
    }
    case "date": {
      const d = new Date(v as string);
      return isNaN(d.getTime()) ? undefined : f.date(d);
    }
    case "enum":
      return ENUMS[String(v)] ?? String(v);
    case "km": {
      const n = num(v);
      return n === null ? undefined : `${n.toLocaleString("en-US")} km`;
    }
    case "bool":
      return v ? "Yes" : "No";
    case "thousandths": {
      const n = num(v);
      return n === null ? undefined : trimNum(n / 1000);
    }
    case "photo":
      return "Photo";
    case "name":
      if (typeof v === "object") return ((v as Json).name as string | undefined)?.trim() || undefined;
      return String(v).trim() || undefined;
    case "vehicle": {
      const o = v as Json;
      if (typeof o !== "object") return String(v);
      const mm = (o.makeAndModel as string | undefined)?.trim();
      const plate = (o.plateNumber as string | undefined)?.trim();
      return [mm, plate && `(${plate})`].filter(Boolean).join(" ") || undefined;
    }
    default: {
      const s = typeof v === "object" ? ((v as Json).name as string | undefined) : String(v);
      return s?.trim() || undefined;
    }
  }
}

function humanize(key: string) {
  const s = key.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function same(a: unknown, b: unknown) {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/* ── Sale items ─────────────────────────────────────────────────── */

type RawItem = {
  price?: number;
  discount?: number;
  quantity?: number;
  unit?: { id?: string; name?: string; toBaseUnit?: number; product?: { name?: string; variable?: boolean; baseUnit?: string } };
};

function itemKey(i: RawItem) {
  return i.unit?.id ?? `${i.unit?.product?.name}/${i.unit?.name}`;
}

function itemName(i: RawItem) {
  const p = i.unit?.product?.name?.trim();
  const u = i.unit?.name?.trim();
  if (!p) return u ?? "Item";
  // "Liter", "Bottle" add nothing for oil sold by volume; "SET" vs "Box" does.
  return u && !i.unit?.product?.variable && u.toLowerCase() !== p.toLowerCase() ? `${p} · ${u}` : p;
}

export function itemQty(i: RawItem) {
  const q = i.quantity ?? 0;
  if (i.unit?.product?.variable) return `${trimNum(q / 1000)} ${i.unit.product.baseUnit?.trim() || "L"}`;
  return `× ${trimNum(q / (i.unit?.toBaseUnit || 1000))}`;
}

function itemChanges(before: RawItem[], after: RawItem[]): AuditChange[] {
  const out: AuditChange[] = [];
  const old = new Map(before.map((i) => [itemKey(i), i]));
  const now = new Map(after.map((i) => [itemKey(i), i]));
  for (const [k, i] of now) {
    const o = old.get(k);
    if (!o) {
      out.push({ field: "Item added", subject: itemName(i), after: itemQty(i) });
      continue;
    }
    if (o.quantity !== i.quantity) out.push({ field: "Quantity", subject: itemName(i), before: itemQty(o), after: itemQty(i) });
    if (o.price !== i.price) out.push({ field: "Price", subject: itemName(i), before: show("money", o.price, NOFMT), after: show("money", i.price, NOFMT) });
    if ((o.discount ?? 0) !== (i.discount ?? 0)) out.push({ field: "Discount", subject: itemName(i), before: show("money", o.discount ?? 0, NOFMT), after: show("money", i.discount ?? 0, NOFMT) });
  }
  for (const [k, o] of old) if (!now.has(k)) out.push({ field: "Item removed", subject: itemName(o), before: itemQty(o) });
  return out;
}

function saleTotal(s: Json): number | null {
  const items = Array.isArray(s.items) ? (s.items as Item[]) : null;
  if (!items) return null;
  const services = ((s.maintenance as Json | null)?.services as MaintenanceService[] | undefined) ?? [];
  try {
    return getTotal({ items, maintenanceServices: services, discount: num(s.discount) ?? 0 });
  } catch {
    return null;
  }
}

const NOFMT: Fmt = { date: (d) => d.toISOString().slice(0, 10) };

/* ── Main ───────────────────────────────────────────────────────── */

export function auditVerb(a: Pick<AuditDTO, "name" | "httpMethod">): AuditVerb {
  const n = (a.name ?? "").toLowerCase();
  if (n.includes("creat") || a.httpMethod === "POST") return "created";
  if (n.includes("delet") || a.httpMethod === "DELETE") return "deleted";
  if (n.includes("paid")) return "paid";
  return "edited";
}

/** The record's own id: from the URL ("/sales/GR-00000004") or, for a create, the saved value. */
export function auditRecordId(a: Pick<AuditDTO, "requestUrl" | "newValue" | "oldValue">): string | undefined {
  const fromUrl = a.requestUrl?.split("?")[0].split("/").filter(Boolean)[1];
  if (fromUrl) return decodeURIComponent(fromUrl);
  const v = parse(a.newValue) ?? parse(a.oldValue);
  return typeof v?.id === "string" ? v.id : undefined;
}

/** What people call the record: the invoice number for a sale, else nothing (UUIDs mean nothing to anyone). */
export function auditRef(a: Pick<AuditDTO, "requestUrl" | "newValue" | "oldValue">): string | undefined {
  const id = auditRecordId(a);
  return id && !UUID.test(id) ? id : undefined;
}

function linkFor(service: AuditServiceEnum, id: string | undefined): string | undefined {
  if (!id) return undefined;
  const e = encodeURIComponent(id);
  switch (service) {
    case AuditServiceEnum.SALE: return `/sales/${e}`;
    case AuditServiceEnum.CUSTOMER: return `/customers/${e}`;
    case AuditServiceEnum.VEHICLE: return `/vehicles/${e}`;
    case AuditServiceEnum.PRODUCT: return `/inventory/products/edit/${e}`;
    case AuditServiceEnum.UNIT: return `/inventory/units/edit/${e}`;
    case AuditServiceEnum.CATEGORY: return `/inventory/categories/edit/${e}`;
    case AuditServiceEnum.SUBCATEGORY: return `/inventory/subcategories/edit/${e}`;
    default: return undefined;
  }
}

export function summarizeAudit(a: AuditDTO, fmt: Fmt = NOFMT): AuditSummary {
  const before = parse(a.oldValue);
  const after = parse(a.newValue);
  const verb = auditVerb(a);
  const id = auditRecordId(a);
  const changes: AuditChange[] = [];

  const known = new Set(FIELDS.map(([k]) => k));
  const keys = [
    ...FIELDS.map(([k]) => k),
    // Anything we have no label for still shows, in plain words, after the known fields.
    ...[...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].filter(
      (k) => !known.has(k) && !SKIP.has(k) && !/Id$/.test(k) && !/At$/.test(k),
    ),
  ];
  const kindOf = (k: string): Kind => FIELDS.find(([f]) => f === k)?.[2] ?? "text";
  const labelOf = (k: string) => FIELDS.find(([f]) => f === k)?.[1] ?? humanize(k);

  if (before && after) {
    for (const k of keys) {
      if (!(k in before) && !(k in after)) continue;
      if (same(before[k], after[k])) continue;
      // Paying in full clears the deposit field; "$100.50 → $0.00" would read as money lost.
      if (k === "paidAmount" && before.status === "HOLD" && after.status === "PAID") continue;
      const kind = kindOf(k);
      const b = show(kind, before[k], fmt);
      const n = show(kind, after[k], fmt);
      if (b === n && kind !== "photo") continue; // e.g. the same customer re-sent with a new note
      changes.push({ field: labelOf(k), before: kind === "photo" ? undefined : b ?? "—", after: kind === "photo" ? "Changed" : n ?? "—" });
    }
    if (Array.isArray(before.items) || Array.isArray(after.items)) {
      changes.push(...itemChanges((before.items as RawItem[]) ?? [], (after.items as RawItem[]) ?? []));
    }
    const tb = saleTotal(before);
    const ta = saleTotal(after);
    if (tb !== null && ta !== null && Math.round(tb) !== Math.round(ta)) {
      changes.push({ field: "Total", before: formatMoney(tb), after: formatMoney(ta) });
    }
  } else {
    // Created or deleted: the facts of the record as it was.
    const v = after ?? before ?? {};
    const side = after ? "after" : "before";
    for (const k of keys) {
      if (!(k in v)) continue;
      const kind = kindOf(k);
      if (kind === "photo") continue;
      if (k === "dueAt" && v.status !== "HOLD") continue; // only a held sale has a pay-by date
      const s = show(kind, v[k], fmt);
      if (s === undefined) continue;
      if (kind === "money" && num(v[k]) === 0 && k !== "price") continue; // "Discount $0.00" is noise
      changes.push({ field: labelOf(k), [side]: s });
    }
    if (Array.isArray(v.items)) {
      for (const i of v.items as RawItem[]) changes.push({ field: "Item", subject: itemName(i), [side]: itemQty(i) });
      const t = saleTotal(v);
      if (t !== null) changes.push({ field: "Total", [side]: formatMoney(t) });
    }
  }

  return {
    verb,
    kind: KIND[a.service] ?? humanize(String(a.service ?? "")),
    ref: auditRef(a),
    link: verb === "deleted" ? undefined : linkFor(a.service, id),
    changes,
  };
}

/** "Status Held → Paid": the first change, for a one-line headline. */
export function changeText(c: AuditChange, tr: (s: string) => string = (s) => s): string {
  const field = c.subject ? `${c.subject} · ${tr(c.field)}` : tr(c.field);
  const val = (s?: string) => (s === undefined ? "" : tr(s));
  if (c.before !== undefined && c.after !== undefined) return `${field} ${val(c.before)} → ${val(c.after)}`;
  return `${field} ${val(c.after ?? c.before)}`.trim();
}
