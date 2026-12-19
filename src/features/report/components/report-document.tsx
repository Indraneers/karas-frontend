import { forwardRef } from "react";
import { formatMoney } from "@/features/currency/utils/currency";
import { AppConfig } from "@/features/app-config/types/app-config";
import { useTr } from "@/lib/i18n";
import { Report } from "../types/report";
import { documentLines, formatQty } from "../utils/report";

export interface DocumentMeta {
  title: string;
  period: string;
  scope: string;
  generated: string;
  by: string;
  bucketLabel: string;
  periodLabel: (start: string) => string;
  config?: AppConfig;
}

/** A4 page rules for the print, injected by react-to-print. */
export const REPORT_PAGE_STYLE = `
  @page { size: A4 portrait; margin: 12mm 0 14mm 0;
    @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt system-ui, sans-serif; color: #555; margin-right: 12mm; } }
  html, body { background: #fff !important; color: #000 !important; margin: 0 !important; }
  body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  *, *::before, *::after { animation: none !important; transition: none !important; }
  tbody > tr { opacity: 1 !important; transform: none !important; }
`;

const th = "border-b border-black py-1.5 px-2 text-left text-[8pt] font-semibold uppercase tracking-wide";
const td = "py-1 px-2 align-top";
const num = "text-right tabular-nums";

/**
 * The printed report: black on white, tables and rules only. Hidden on screen,
 * shown in the print frame. Headers repeat on each page.
 */
export const ReportDocument = forwardRef<HTMLDivElement, { report: Report; meta: DocumentMeta }>(({ report, meta }, ref) => {
  const tr = useTr();
  const lines = documentLines(report.rows);
  const t = report.totals;
  const net = t.amount - t.discount;
  const c = meta.config;

  return (
    <div ref={ref} className="hidden box-border w-full bg-white px-[12mm] font-sans text-[9pt] leading-snug text-black print:block">
      {/* Letterhead */}
      <div className="flex items-start justify-between gap-8 border-b-2 border-black pb-3">
        <div className="min-w-0">
          <div className="text-[13pt] font-bold uppercase tracking-wide">{c?.branchNameEn || "Grantt"}</div>
          {c?.branchNameKh && <div className="text-[9pt]">{c.branchNameKh}</div>}
          {c?.addressEn && <div className="mt-1 max-w-[95mm] text-[8pt] text-neutral-700">{c.addressEn}</div>}
          {!!c?.phoneNumbers?.length && <div className="text-[8pt] text-neutral-700">{tr("Tel")}: {c.phoneNumbers.join(", ")}</div>}
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[15pt] font-bold uppercase tracking-wider">{meta.title}</div>
          <table className="mt-1 ml-auto text-[8pt]">
            <tbody>
              <tr><td className="pr-3 text-neutral-600">{tr("Period")}</td><td className="text-right font-medium">{meta.period}</td></tr>
              <tr><td className="pr-3 text-neutral-600">{tr("Items")}</td><td className="text-right font-medium">{meta.scope}</td></tr>
              <tr><td className="pr-3 text-neutral-600">{tr("Generated")}</td><td className="text-right">{meta.generated}</td></tr>
              {meta.by && <tr><td className="pr-3 text-neutral-600">{tr("By")}</td><td className="text-right">{meta.by}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary */}
      <h2 className="mt-5 text-[10pt] font-bold uppercase tracking-wide">{tr("Summary")}</h2>
      <table className="mt-1.5 w-[95mm] border-collapse">
        <tbody>
          <tr className="border-b border-neutral-300"><td className={td}>{tr("Item sales")}</td><td className={`${ td } ${ num }`}>{formatMoney(t.amount)}</td></tr>
          {t.discount > 0 && <tr className="border-b border-neutral-300"><td className={td}>{tr("Less: invoice discounts")}</td><td className={`${ td } ${ num }`}>{formatMoney(-t.discount)}</td></tr>}
          <tr className="border-b-2 border-black font-bold"><td className={td}>{tr("Net item sales")}</td><td className={`${ td } ${ num }`}>{formatMoney(net)}</td></tr>
          <tr className="border-b border-neutral-300"><td className={td}>{tr("Number of sales")}</td><td className={`${ td } ${ num }`}>{t.documents.toLocaleString("en-US")}</td></tr>
          <tr className="border-b border-neutral-300"><td className={td}>{tr("Lines sold")}</td><td className={`${ td } ${ num }`}>{t.lines.toLocaleString("en-US")}</td></tr>
        </tbody>
      </table>

      {/* By item */}
      <h2 className="mt-6 text-[10pt] font-bold uppercase tracking-wide">{tr("Sales by item")}</h2>
      <table className="mt-1.5 w-full border-collapse">
        <thead>
          <tr>
            <th className={`${ th } w-[9mm] ${ num }`}>{tr("No.")}</th>
            <th className={th}>{tr("Product")}</th>
            <th className={th}>{tr("Code")}</th>
            <th className={th}>{tr("Size")}</th>
            <th className={`${ th } ${ num }`}>{tr("Qty")}</th>
            <th className={`${ th } ${ num }`}>{tr("Lines")}</th>
            <th className={`${ th } ${ num }`}>{tr("Amount (USD)")}</th>
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 && (
            <tr><td colSpan={7} className={`${ td } py-4 text-center text-neutral-600`}>{tr("No sales in this period.")}</td></tr>
          )}
          {lines.map((l, i) =>
            l.kind === "group" ? (
              <tr key={i} className="break-after-avoid bg-neutral-100">
                <td colSpan={7} className="px-2 pb-1 pt-2.5 font-bold">
                  {l.name} <span className="font-normal text-neutral-600">· {l.category}</span>
                </td>
              </tr>
            ) : l.kind === "item" ? (
              <tr key={i} className="break-inside-avoid border-b border-neutral-200">
                <td className={`${ td } ${ num } text-neutral-600`}>{l.no}</td>
                <td className={td}>{l.product ?? ""}</td>
                <td className={`${ td } text-neutral-700`}>{l.code ?? ""}</td>
                <td className={td}>{l.size}</td>
                <td className={`${ td } ${ num }`}>{formatQty(l.quantity)}</td>
                <td className={`${ td } ${ num }`}>{l.lines}</td>
                <td className={`${ td } ${ num }`}>{formatMoney(l.amount)}</td>
              </tr>
            ) : (
              <tr key={i} className="break-inside-avoid border-t border-black font-semibold">
                <td colSpan={5} className={`${ td } text-right`}>{tr("Subtotal · {name}", { name: l.name })}</td>
                <td className={`${ td } ${ num }`}>{l.lines}</td>
                <td className={`${ td } ${ num }`}>{formatMoney(l.amount)}</td>
              </tr>
            )
          )}
        </tbody>
        {lines.length > 0 && (
          <tfoot className="table-row-group">
            <tr className="border-t-2 border-black font-bold">
              <td colSpan={5} className={`${ td } pt-2 text-right uppercase`}>{tr("Total")}</td>
              <td className={`${ td } ${ num } pt-2`}>{t.lines.toLocaleString("en-US")}</td>
              <td className={`${ td } ${ num } pt-2`}>{formatMoney(t.amount)}</td>
            </tr>
          </tfoot>
        )}
      </table>

      {/* By period */}
      <h2 className="mt-6 break-after-avoid text-[10pt] font-bold uppercase tracking-wide">{tr("Sales by {bucket}", { bucket: meta.bucketLabel })}</h2>
      <table className="mt-1.5 w-[120mm] border-collapse">
        <thead>
          <tr>
            <th className={th}>{tr("Period")}</th>
            <th className={`${ th } ${ num }`}>{tr("Sales")}</th>
            <th className={`${ th } ${ num }`}>{tr("Lines")}</th>
            <th className={`${ th } ${ num }`}>{tr("Amount (USD)")}</th>
          </tr>
        </thead>
        <tbody>
          {report.timeline.map((p) => (
            <tr key={p.start} className="break-inside-avoid border-b border-neutral-200">
              <td className={td}>{meta.periodLabel(p.start)}</td>
              <td className={`${ td } ${ num }`}>{p.documents}</td>
              <td className={`${ td } ${ num }`}>{p.lines}</td>
              <td className={`${ td } ${ num }`}>{formatMoney(p.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="table-row-group">
          <tr className="border-t-2 border-black font-bold">
            <td className={`${ td } pt-2 uppercase`}>{tr("Total")}</td>
            <td className={`${ td } ${ num } pt-2`}>{t.documents.toLocaleString("en-US")}</td>
            <td className={`${ td } ${ num } pt-2`}>{t.lines.toLocaleString("en-US")}</td>
            <td className={`${ td } ${ num } pt-2`}>{formatMoney(t.amount)}</td>
          </tr>
        </tfoot>
      </table>

      <p className="mt-6 border-t border-neutral-300 pt-2 text-[7.5pt] text-neutral-600">
        {tr("Amounts are item prices less line discounts, in US dollars. Invoice discounts are not split by item. Services are not included. Deleted sales are excluded.")}
      </p>
    </div>
  );
});
ReportDocument.displayName = "ReportDocument";
