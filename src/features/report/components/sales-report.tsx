import { useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { useReactToPrint } from "react-to-print";
import { useAuth } from "react-oidc-context";
import { DatePickerInput } from "@/components/ui/datepicker-input";
import { getConfig } from "@/features/app-config/api/app-config";
import { FileSpreadsheet, Printer, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Section } from "@/components/section";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TypographyH1 } from "@/components/ui/typography/h1";
import { formatMoney } from "@/features/currency/utils/currency";
import { dateKm, T, useLang, useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getReport } from "../api/report";
import { Bucket, ReportQuery, ReportScope } from "../types/report";
import { downloadExcel } from "../utils/excel";
import { iso } from "../utils/report";
import { filterRows, groupRows, PRESETS, presetOf, presetRange, scopeKey, scopeName } from "../utils/report";
import { ReportChart } from "./report-chart";
import { ReportTable } from "./report-table";
import { DocumentMeta, REPORT_PAGE_STYLE, ReportDocument } from "./report-document";

const BUCKETS: { id: Bucket; label: string }[] = [
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" }
];

/**
 * Sales by item over time. The period, grouping and the item it is narrowed to
 * live in the URL, so a report can be bookmarked or sent. Restock will reuse
 * the same page with another kind.
 */
export function SalesReport({ query, onChange }: { query: ReportQuery; onChange: (q: ReportQuery) => void }) {
  const tr = useTr();
  const { lang } = useLang();
  const [text, setText] = useState("");
  const [exporting, setExporting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const report = useQuery({
    queryKey: ["reports", "sales", query],
    queryFn: () => getReport("sales", query),
    placeholderData: keepPreviousData
  });
  const data = report.data;
  const rows = useMemo(() => filterRows(data?.rows ?? [], text), [data, text]);
  const groups = useMemo(() => groupRows(rows), [rows]);
  const top = useMemo(() => groupRows(data?.rows ?? []).flatMap((g) => g.products).sort((a, b) => b.amount - a.amount)[0], [data]);
  const scope: ReportScope = { categoryId: query.categoryId, subcategoryId: query.subcategoryId, productId: query.productId, unitId: query.unitId };
  const scoped = scopeKey(scope) != null;
  const scopeLabel = data ? scopeName(scope, data.rows) : null;
  const preset = presetOf(query.from, query.to);
  const bucket = data?.bucket ?? query.bucket ?? "day";
  const title = tr("Sales report");

  const day = (s: string) => format(new Date(s + "T00:00:00"), "d MMM yyyy", lang === "km" ? { locale: dateKm } : undefined);
  const period = query.from === query.to ? day(query.from) : `${ day(query.from) } – ${ day(query.to) }`;

  const auth = useAuth();
  const config = useQuery({ queryKey: ["config"], queryFn: getConfig, staleTime: 5 * 60_000 });
  const loc = lang === "km" ? { locale: dateKm } : undefined;
  const meta: DocumentMeta = {
    title,
    period,
    scope: scopeLabel ?? tr("All items"),
    generated: format(new Date(), "d MMM yyyy, HH:mm", loc),
    by: (auth.user?.profile?.name ?? auth.user?.profile?.preferred_username ?? "").toString(),
    bucketLabel: tr(bucket),
    periodLabel: (start) => {
      const d = new Date(start + "T00:00:00");
      return bucket === "month" ? format(d, "MMMM yyyy", loc)
        : bucket === "week" ? tr("Week of {date}", { date: format(d, "d MMM yyyy", loc) })
          : format(d, "EEE d MMM yyyy", loc);
    },
    config: config.data
  };

  const print = useReactToPrint({ contentRef: printRef, documentTitle: `${ title } ${ query.from } to ${ query.to }`, pageStyle: REPORT_PAGE_STYLE });
  const set = (patch: Partial<ReportQuery>) => onChange({ ...query, ...patch });
  const narrow = (s: ReportScope) => {
    setText(""); onChange({ from: query.from, to: query.to, bucket: query.bucket, ...s }); 
  };
  const widen = () => narrow({});

  const exportExcel = async () => {
    if (!data) return;
    setExporting(true);
    try {
      await downloadExcel(data, meta, tr);
    }
    catch {
      toast.error(tr("Couldn't make the Excel file. Try again."));
    }
    finally {
      setExporting(false);
    }
  };

  const litres = data && (query.productId || query.unitId) && data.rows[0]
    ? `${ (data.totals.quantity / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 }) } ${ top?.baseUnit ?? "" }`
    : null;

  return (
    <Section>
      <SectionHeader>
        <TypographyH1><T>Reports</T></TypographyH1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => print()} disabled={!data}>
            <Printer className="size-4" strokeWidth={1.8} /> <T>Print</T>
          </Button>
          <Button variant="outline" size="sm" className="rounded-full" onClick={exportExcel} disabled={!data || exporting}>
            <FileSpreadsheet className="size-4" strokeWidth={1.8} /> {exporting ? <T>Making…</T> : "Excel"}
          </Button>
        </div>
      </SectionHeader>

      <SectionContent>
        {/* Period and grouping */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => set({ ...presetRange(p.id), bucket: undefined })}
                className={cn(
                  "h-9 shrink-0 rounded-full px-3.5 text-[13px] font-medium transition-colors pointer-coarse:h-10",
                  preset === p.id ? "bg-foreground text-background" : "bg-secondary text-foreground hover:bg-secondary/70"
                )}
              >
                <T>{p.label}</T>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <DatePickerInput
              aria-label={tr("From")}
              formatString="d MMM yyyy"
              value={new Date(query.from + "T00:00:00")}
              onChange={(d) => d && set({ from: iso(d), ...(iso(d) > query.to ? { to: iso(d) } : {}), bucket: undefined })}
              className={cn("h-9 w-[150px] rounded-full text-[13px] tabular-nums", !preset && "border-foreground/40")}
            />
            <span className="text-muted-foreground">–</span>
            <DatePickerInput
              aria-label={tr("To")}
              formatString="d MMM yyyy"
              value={new Date(query.to + "T00:00:00")}
              onChange={(d) => d && set({ to: iso(d), ...(iso(d) < query.from ? { from: iso(d) } : {}), bucket: undefined })}
              className={cn("h-9 w-[150px] rounded-full text-[13px] tabular-nums", !preset && "border-foreground/40")}
            />
          </div>
          <div role="group" aria-label={tr("Group by")} className="flex rounded-full bg-secondary p-1 lg:ml-auto">
            {BUCKETS.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={bucket === b.id}
                onClick={() => set({ bucket: b.id })}
                className={cn(
                  "h-7 rounded-full px-3 text-[13px] font-medium transition-colors pointer-coarse:h-8",
                  bucket === b.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <T>{b.label}</T>
              </button>
            ))}
          </div>
        </div>

        <div className={cn("mt-6 transition-opacity", report.isPlaceholderData && "opacity-60")}>
          {/* What the report covers */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] text-muted-foreground">{period}</span>
            <span className="text-foreground/25">·</span>
            {scoped ? (
              <span className="inline-flex h-8 items-center gap-1 rounded-full bg-foreground pl-3 pr-1 text-[13px] font-medium text-background">
                {scopeLabel ?? <T>Loading…</T>}
                <button type="button" onClick={widen} aria-label={tr("Show all items")} className="grid size-6 place-items-center rounded-full hover:bg-background/20">
                  <X className="size-3.5" />
                </button>
              </span>
            ) : (
              <span className="text-[13px] font-medium"><T>All items</T></span>
            )}
          </div>

          {/* Totals */}
          <div className="-mx-4 mt-3 grid grid-cols-2 border-y lg:-mx-6 lg:grid-cols-4 [&>*]:border-border [&>*:nth-child(odd)]:border-r lg:[&>*]:border-r lg:[&>*:last-child]:border-r-0 [&>*:nth-child(-n+2)]:border-b lg:[&>*]:border-b-0">
            <Stat label={tr("Total sold")} value={data ? formatMoney(data.totals.amount) : undefined}
              sub={data?.totals.discount ? tr("{money} invoice discounts", { money: formatMoney(-data.totals.discount) }) : tr("Items only, before invoice discounts")} />
            <Stat label={tr("Sales")} value={data?.totals.documents.toLocaleString("en-US")}
              sub={data && data.totals.documents ? tr("{money} per sale", { money: formatMoney(data.totals.amount / data.totals.documents) }) : undefined} />
            <Stat label={tr("Lines")} value={data?.totals.lines.toLocaleString("en-US")}
              sub={data ? tr(data.rows.length === 1 ? "{n} size" : "{n} sizes", { n: data.rows.length }) : undefined} />
            <Stat label={litres ? tr("Quantity") : tr("Best seller")}
              value={data ? (litres ?? top?.productName ?? "—") : undefined}
              small={!litres}
              sub={!litres && top ? formatMoney(top.amount) : undefined} />
          </div>

          {/* Timeline */}
          <div className="py-6">
            {data ? <ReportChart points={data.timeline} bucket={data.bucket} /> : <Skeleton className="h-[240px] w-full rounded-xl" />}
          </div>

          {/* By item */}
          <div className="flex items-center justify-between gap-3 pb-3">
            <h2 className="text-lg font-semibold tracking-tight"><T>By item</T></h2>
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.8} />
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={tr("Search items…")}
                className="h-9 w-full rounded-full border border-input bg-card pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/40"
              />
            </div>
          </div>
          <div className="-mx-4 lg:-mx-6">
            {report.isLoading ? (
              <div className="space-y-2 px-4 lg:px-6">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
            ) : report.isError ? (
              <p className="px-6 py-12 text-center text-sm text-muted-foreground"><T>{"Couldn't load the report. Try again."}</T></p>
            ) : groups.length === 0 ? (
              <p className="px-6 py-12 text-center text-sm text-muted-foreground">
                {text ? tr("Nothing matches “{q}”.", { q: text }) : <T>No sales in this period.</T>}
              </p>
            ) : (
              <ReportTable groups={groups} total={data?.totals.amount ?? 0} onScope={narrow} />
            )}
          </div>
          <p className="pt-4 text-[12px] text-muted-foreground"><T>{"Services aren't included."}</T></p>
        </div>
        {data && <ReportDocument ref={printRef} report={data} meta={meta} />}
      </SectionContent>
    </Section>
  );
}

function Stat({ label, value, sub, small }: { label: string; value?: string; sub?: string; small?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-4 py-5 lg:px-6">
      <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      {value === undefined ? (
        <Skeleton className="h-9 w-24 rounded-lg" />
      ) : (
        <span className={cn("truncate font-semibold tracking-tight tabular-nums", small ? "text-[20px] leading-9" : "text-[30px] leading-tight")}>{value}</span>
      )}
      <span className="min-h-5 truncate text-[13px] text-muted-foreground">{sub}</span>
    </div>
  );
}
