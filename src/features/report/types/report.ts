/** Mirrors ReportDto on the server. Quantities are thousandths of the base unit, amounts are cents. */
export type ReportKind = "sales";
export type Bucket = "day" | "week" | "month";

export interface ReportTotals {
  amount: number;
  quantity: number;
  lines: number;
  documents: number;
  /** Invoice-wide discounts; only filled when the report covers everything. */
  discount: number;
}

export interface ReportPoint {
  start: string;
  amount: number;
  quantity: number;
  lines: number;
  documents: number;
}

export interface ReportRow {
  categoryId: string;
  categoryName: string;
  subcategoryId: string;
  subcategoryName: string;
  productId: string;
  productName: string;
  productIdentifier: string | null;
  variable: boolean;
  baseUnit: string | null;
  unitId: string;
  unitName: string;
  toBaseUnit: number;
  quantity: number;
  lines: number;
  documents: number;
  amount: number;
}

export interface Report {
  kind: ReportKind;
  from: string;
  to: string;
  bucket: Bucket;
  totals: ReportTotals;
  timeline: ReportPoint[];
  rows: ReportRow[];
}

export interface ReportScope {
  categoryId?: string;
  subcategoryId?: string;
  productId?: string;
  unitId?: string;
}

export interface ReportQuery extends ReportScope {
  from: string;
  to: string;
  bucket?: Bucket;
}
