import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SalesReport } from "@/features/report/components/sales-report";
import { Bucket, ReportQuery } from "@/features/report/types/report";
import { presetRange } from "@/features/report/utils/report";

type Search = Partial<ReportQuery>;

const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
const id = (v: unknown) => (typeof v === "string" && v ? v : undefined);

export const Route = createFileRoute("/_protected_layout/_dashboard_layout/reports/")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    from: date(s.from),
    to: date(s.to),
    bucket: ["day", "week", "month"].includes(s.bucket as string) ? (s.bucket as Bucket) : undefined,
    categoryId: id(s.categoryId),
    subcategoryId: id(s.subcategoryId),
    productId: id(s.productId),
    unitId: id(s.unitId)
  }),
  component: ReportsPage
});

function ReportsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  // No dates in the link: today.
  const today = presetRange("today");
  const query: ReportQuery = { ...search, from: search.from ?? today.from, to: search.to ?? today.to };
  return <SalesReport query={query} onChange={(q) => navigate({ search: q, replace: true })} />;
}
