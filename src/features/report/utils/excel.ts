import { Report } from "../types/report";
import { baseLabel, documentLines, groupRows, sizeMeasure } from "./report";
import type { DocumentMeta } from "../components/report-document";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Cell = Record<string, any> | null;

const MONEY = "#,##0.00";
const QTY = "#,##0.##";
const GREY = "#F2F2F2";
const RULE = "#BFBFBF";

const text = (value: string | null | undefined, style: Record<string, any> = {}): Cell => ({ value: value ?? "", type: String, ...style });
const money = (cents: number, style: Record<string, any> = {}): Cell => ({ value: cents / 100, type: Number, format: MONEY, align: "right", ...style });
const count = (n: number, style: Record<string, any> = {}): Cell => ({ value: n, type: Number, align: "right", ...style });
const qty = (n: number, style: Record<string, any> = {}): Cell => ({ value: Math.round(n * 100) / 100, type: Number, format: QTY, align: "right", ...style });

const headCell = (value: string, right = false): Cell => ({
  value, type: String, fontWeight: "bold", backgroundColor: GREY,
  topBorderStyle: "thin", bottomBorderStyle: "thin", align: right ? "right" : "left"
});
const blankRow = (n: number): Cell[] => Array.from({ length: n }, () => null);

/** Letterhead, report title and the facts about this run, at the top of a sheet. */
function letterhead(meta: DocumentMeta, tr: (s: string) => string, width: number): Cell[][] {
  const c = meta.config;
  const span = (cell: Cell): Cell[] => [{ ...cell, columnSpan: width }, ...blankRow(width - 1)];
  const rows: Cell[][] = [
    span(text((c?.branchNameEn || "Grantt").toUpperCase(), { fontWeight: "bold", fontSize: 14 }))
  ];
  if (c?.branchNameKh) rows.push(span(text(c.branchNameKh)));
  if (c?.addressEn) rows.push(span(text(c.addressEn, { textColor: "#595959" })));
  if (c?.phoneNumbers?.length) rows.push(span(text(`${ tr("Tel") }: ${ c.phoneNumbers.join(", ") }`, { textColor: "#595959" })));
  rows.push(blankRow(width));
  rows.push(span(text(meta.title.toUpperCase(), { fontWeight: "bold", fontSize: 13 })));
  const fact = (label: string, value: string): Cell[] => [
    text(label, { textColor: "#595959" }), { ...text(value), columnSpan: width - 1 }, ...blankRow(width - 2)
  ];
  rows.push(fact(tr("Period"), meta.period));
  rows.push(fact(tr("Items"), meta.scope));
  rows.push(fact(tr("Generated"), meta.by ? `${ meta.generated } · ${ meta.by }` : meta.generated));
  rows.push(blankRow(width));
  return rows;
}

export async function workbook(report: Report, meta: DocumentMeta, tr: (s: string) => string) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const t = report.totals;
  const W = 7;

  /* Sheet 1: the report */
  const sheet: Cell[][] = letterhead(meta, tr, W);
  const sum = (label: string, cell: Cell, style: Record<string, any> = {}): Cell[] => [
    { ...text(label, style), columnSpan: 3 }, null, null, { ...cell, ...style }, ...blankRow(W - 4)
  ];
  sheet.push([{ ...text(tr("Summary").toUpperCase(), { fontWeight: "bold" }), columnSpan: W }, ...blankRow(W - 1)]);
  sheet.push(sum(tr("Item sales"), money(t.amount), { bottomBorderStyle: "thin", bottomBorderColor: RULE }));
  if (t.discount > 0) sheet.push(sum(tr("Less: invoice discounts"), money(-t.discount), { bottomBorderStyle: "thin", bottomBorderColor: RULE }));
  sheet.push(sum(tr("Net item sales"), money(t.amount - t.discount), { fontWeight: "bold", bottomBorderStyle: "medium" }));
  sheet.push(sum(tr("Number of sales"), count(t.documents), { bottomBorderStyle: "thin", bottomBorderColor: RULE }));
  sheet.push(sum(tr("Lines sold"), count(t.lines), { bottomBorderStyle: "thin", bottomBorderColor: RULE }));
  sheet.push(blankRow(W));

  sheet.push([{ ...text(tr("Sales by item").toUpperCase(), { fontWeight: "bold" }), columnSpan: W }, ...blankRow(W - 1)]);
  sheet.push([
    headCell(tr("No."), true), headCell(tr("Product")), headCell(tr("Code")), headCell(tr("Size")),
    headCell(tr("Qty"), true), headCell(tr("Lines"), true), headCell(tr("Amount (USD)"), true)
  ]);
  const thin = { bottomBorderStyle: "thin", bottomBorderColor: RULE };
  for (const l of documentLines(report.rows)) {
    if (l.kind === "group") {
      sheet.push([{ ...text(`${ l.name }  ·  ${ l.category }`, { fontWeight: "bold", backgroundColor: GREY }), columnSpan: W }, ...blankRow(W - 1)]);
    }
    else if (l.kind === "item") {
      sheet.push([
        count(l.no, { ...thin, textColor: "#595959" }), text(l.product, thin), text(l.code, { ...thin, textColor: "#404040" }), text(l.size, thin),
        qty(l.quantity, thin), count(l.lines, thin), money(l.amount, thin)
      ]);
    }
    else {
      const st = { fontWeight: "bold", topBorderStyle: "thin" };
      sheet.push([
        { ...text(tr("Subtotal · {name}").replace("{name}", l.name), { ...st, align: "right" }), columnSpan: 5 }, ...blankRow(4),
        count(l.lines, st), money(l.amount, st)
      ]);
      sheet.push(blankRow(W));
    }
  }
  const total = { fontWeight: "bold", topBorderStyle: "medium", bottomBorderStyle: "double" };
  sheet.push([
    { ...text(tr("Total").toUpperCase(), { ...total, align: "right" }), columnSpan: 5 }, ...blankRow(4),
    count(t.lines, total), money(t.amount, total)
  ]);
  sheet.push(blankRow(W));
  sheet.push([{ ...text(tr("Amounts are item prices less line discounts, in US dollars. Invoice discounts are not split by item. Services are not included. Deleted sales are excluded."), { fontSize: 9, textColor: "#595959", wrap: true }), columnSpan: W }, ...blankRow(W - 1)]);

  /* Sheet 2: by period */
  const P = 4;
  const periods: Cell[][] = letterhead(meta, tr, P);
  periods.push([headCell(tr("Period")), headCell(tr("Sales"), true), headCell(tr("Lines"), true), headCell(tr("Amount (USD)"), true)]);
  for (const p of report.timeline) {
    periods.push([text(meta.periodLabel(p.start), thin), count(p.documents, thin), count(p.lines, thin), money(p.amount, thin)]);
  }
  periods.push([text(tr("Total").toUpperCase(), total), count(t.documents, total), count(t.lines, total), money(t.amount, total)]);

  /* Sheet 3: one flat row per size, for filters and pivots */
  const data: Cell[][] = [[
    headCell(tr("Category")), headCell(tr("Subcategory")), headCell(tr("Product")), headCell(tr("Code")), headCell(tr("Size")),
    headCell(tr("Qty"), true), headCell(tr("Unit")), headCell(tr("Total in base unit"), true), headCell(tr("Base unit")),
    headCell(tr("Lines"), true), headCell(tr("Sales"), true), headCell(tr("Amount (USD)"), true)
  ]];
  for (const g of groupRows(report.rows)) for (const p of g.products) for (const r of p.sizes) {
    const m = sizeMeasure(r);
    data.push([
      text(g.categoryName), text(g.subcategoryName), text(p.productName), text(p.identifier), text(r.unitName),
      qty(m.quantity), text(m.unit), qty(r.quantity / 1000), text(baseLabel(r)),
      count(r.lines), count(r.documents), money(r.amount)
    ]);
  }

  const name = `${ meta.title } ${ report.from } to ${ report.to }`.replace(/[\\/:*?"<>|]/g, "-");
  const sheetName = (s: string) => s.replace(/[\\/?*[\]:]/g, " ").slice(0, 31);
  const file = writeXlsxFile([
    { sheet: sheetName(tr("Report")), data: sheet, columns: [7, 40, 18, 16, 10, 8, 15].map((width) => ({ width })), showGridLines: false, orientation: "portrait" },
    { sheet: sheetName(tr("Sales by {bucket}").replace("{bucket}", meta.bucketLabel)), data: periods, columns: [22, 10, 10, 15].map((width) => ({ width })), showGridLines: false },
    { sheet: sheetName(tr("Data")), data, columns: [18, 26, 36, 14, 14, 10, 12, 12, 9, 8, 8, 14].map((width) => ({ width })), stickyRowsCount: 1 }
  ] as never, { fontFamily: "Calibri", fontSize: 10 } as never);
  return { name, file };
}

export async function downloadExcel(report: Report, meta: DocumentMeta, tr: (s: string) => string) {
  const { name, file } = await workbook(report, meta, tr);
  await file.toFile(`${ name }.xlsx`);
}
