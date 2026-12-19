import { format } from "date-fns";
import { Report } from "../types/report";
import { baseLabel, groupRows, sizeCount } from "./report";

type Cell = { value?: string | number | null; type?: StringConstructor | NumberConstructor; format?: string; fontWeight?: "bold" } | null;

const MONEY = "#,##0.00";
const head = (labels: string[]): Cell[] => labels.map((value) => ({ value, fontWeight: "bold" }));
const money = (cents: number): Cell => ({ value: cents / 100, type: Number, format: MONEY });
const n = (value: number): Cell => ({ value, type: Number });
const s = (value: string | null | undefined): Cell => ({ value: value ?? "", type: String });

/**
 * One workbook per report: Summary, Items (subcategory → product → size, one row
 * per size) and Timeline. Loaded on demand so the page doesn't carry the writer.
 */
interface ExcelOpts { title: string; scope: string | null; tr: (s: string) => string }

export async function downloadExcel(report: Report, opts: ExcelOpts) {
  const { name, file } = await workbook(report, opts);
  await file.toFile(`${ name }.xlsx`);
}

export async function workbook(report: Report, opts: ExcelOpts) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const { tr } = opts;

  const summary: Cell[][] = [
    [{ value: opts.title, fontWeight: "bold" }],
    [s(tr("From")), s(report.from)],
    [s(tr("To")), s(report.to)],
    [s(tr("Items")), s(opts.scope ?? tr("All items"))],
    [],
    [s(tr("Total sold")), money(report.totals.amount)],
    ...(report.totals.discount ? [[s(tr("Invoice discounts")), money(-report.totals.discount)]] : []),
    [s(tr("Sales")), n(report.totals.documents)],
    [s(tr("Lines")), n(report.totals.lines)],
    [],
    [s(tr("Services aren't included."))],
    [s(format(new Date(), "yyyy-MM-dd HH:mm"))]
  ];

  const items: Cell[][] = [head([tr("Category"), tr("Subcategory"), tr("Product"), tr("Code"), tr("Size"), tr("Quantity"), tr("Unit"), tr("Total in base unit"), tr("Base unit"), tr("Lines"), tr("Sales"), tr("Amount ($)")])];
  for (const sub of groupRows(report.rows)) {
    for (const p of sub.products) {
      for (const r of p.sizes) {
        const loose = r.variable && (r.toBaseUnit || 1000) === 1000;
        items.push([
          s(sub.categoryName), s(sub.subcategoryName), s(p.productName), s(p.identifier), s(r.unitName),
          n(Math.round(sizeCount(r) * 100) / 100), s(loose ? baseLabel(r) : r.unitName),
          n(Math.round(r.quantity / 10) / 100), s(baseLabel(r)),
          n(r.lines), n(r.documents), money(r.amount)
        ]);
      }
    }
  }

  const timeline: Cell[][] = [head([tr("Period starts"), tr("Amount ($)"), tr("Sales"), tr("Lines")])];
  for (const p of report.timeline) timeline.push([s(p.start), money(p.amount), n(p.documents), n(p.lines)]);

  const name = `${ opts.title } ${ report.from } – ${ report.to }`.replace(/[\\/:*?"<>|]/g, "-");
  const file = writeXlsxFile([
    { sheet: tr("Summary").slice(0, 31), data: summary, columns: [{ width: 24 }, { width: 16 }] },
    { sheet: tr("Items").slice(0, 31), data: items, columns: [18, 26, 36, 14, 16, 10, 10, 12, 8, 8, 8, 12].map((width) => ({ width })) },
    { sheet: tr("Timeline").slice(0, 31), data: timeline, columns: [14, 14, 8, 8].map((width) => ({ width })) }
  ] as never);
  return { name, file };
}
