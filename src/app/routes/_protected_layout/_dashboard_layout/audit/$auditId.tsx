import { Section } from "@/components/section";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { TypographyH1 } from "@/components/ui/typography/h1";
import { getAuditById } from "@/features/audit/api/audit";
import { useQuery } from "@tanstack/react-query";
import { Differ, Viewer } from "json-diff-kit";
import "json-diff-kit/dist/viewer.css";

import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowRight, ChevronDown, Copy } from "lucide-react";
import { AuditAction } from "@/features/audit/utils/action";
import { Facts } from "@/features/sale/components/sale-detail";
import { Button } from "@/components/ui/button";
import { T, trNow, useTr } from "@/lib/i18n";
import { AuditChange, summarizeAudit } from "@/features/audit/utils/summary";
import { useDay, useStamp, useWho } from "@/features/audit/utils/who";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute(
  "/_protected_layout/_dashboard_layout/audit/$auditId",
)({
  component: () => <AuditDetailPage />,
});

export function AuditDetailPage() {
  const { auditId } = Route.useParams();
  const tr = useTr();
  const who = useWho();
  const stamp = useStamp();
  const day = useDay();
  const [raw, setRaw] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["audit", auditId],
    queryFn: () => getAuditById(auditId),
  });

  const summary = useMemo(() => (data ? summarizeAudit(data, { date: day }) : null), [data, day]);
  const title = summary ? (summary.ref ? `${tr(summary.kind)} ${summary.ref}` : data?.resourceName || tr(summary.kind)) : "";
  // A sale's resourceName is "customer - vehicle": say it under the invoice number.
  const sub = summary?.ref && data?.resourceName ? data.resourceName : null;

  return (
    <Section className="pb-12">
      <SectionHeader className="justify-start gap-2">
        <Link to="/audit" className="text-sm text-muted-foreground hover:text-foreground"><T>Activity</T></Link>
        <span className="text-muted-foreground/50">/</span>
        <TypographyH1 className="truncate">{title || <T>Change</T>}</TypographyH1>
      </SectionHeader>
      <SectionContent className="space-y-8 pt-2">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section className="min-w-0">
            {data ? <AuditAction name={data.name} /> : <Skeleton className="h-6 w-20" />}
            <div className="mt-3 text-[30px] font-semibold leading-tight tracking-tight">{title || <Skeleton className="h-9 w-72" />}</div>
            {sub && <div className="mt-0.5 truncate text-[15px] text-muted-foreground">{sub}</div>}
            <div className="mt-1 text-sm text-muted-foreground">
              {data ? `${who(data.user?.username)} · ${stamp(data.timestamp)}` : ""}
            </div>
            {summary?.link && (
              <Button asChild variant="outline" className="mt-4 h-10 rounded-full px-4">
                <Link to={summary.link}>
                  {tr("Open {what}", { what: tr(summary.kind.toLowerCase()) })}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            )}
          </section>
          <aside className="h-fit rounded-[20px] border bg-card p-5">
            <Facts
              rows={[
                [tr("Area"), summary ? tr(summary.kind) : "—"],
                [tr("By"), data ? who(data.user?.username) : "—"],
                [tr("When"), data ? stamp(data.timestamp) : "—"],
              ]}
            />
          </aside>
        </div>

        <section>
          <h2 className="mb-3 text-lg font-semibold tracking-tight">
            <T>{summary?.verb === "created" || summary?.verb === "deleted" ? "Summary" : "What changed"}</T>
          </h2>
          {isLoading ? (
            <div className="flex flex-col gap-1">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
            </div>
          ) : summary && summary.changes.length ? (
            <ChangeList changes={summary.changes} />
          ) : (
            <p className="text-sm text-muted-foreground"><T>No visible changes.</T></p>
          )}
        </section>

        {data && <RawDiff open={raw} onToggle={() => setRaw((v) => !v)} oldValue={data.oldValue} newValue={data.newValue} />}
      </SectionContent>
    </Section>
  );
}

function ChangeList({ changes }: { changes: AuditChange[] }) {
  const tr = useTr();
  const val = (s?: string) => (s === undefined ? undefined : tr(s));
  return (
    <div className="divide-y overflow-hidden rounded-[20px] border bg-card">
      {changes.map((c, i) => {
        const both = c.before !== undefined && c.after !== undefined;
        return (
          <div key={i} className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center sm:gap-6">
            <div className="min-w-0 text-sm">
              {/* An item line is just its name; other lines say which field. */}
              {c.subject && <span className="font-medium">{c.subject}</span>}
              {c.subject && c.field !== "Item" && <span className="text-muted-foreground"> · </span>}
              {c.field !== "Item" && <span className="text-muted-foreground">{tr(c.field)}</span>}
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[15px] tabular-nums">
              {both ? (
                <>
                  <span className="text-muted-foreground line-through decoration-muted-foreground/40">{val(c.before)}</span>
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="font-semibold">{val(c.after)}</span>
                </>
              ) : (
                <span className={cn("font-medium", c.before !== undefined && c.field.startsWith("Item removed") && "text-muted-foreground line-through")}>
                  {val(c.after ?? c.before)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The raw before/after JSON, for whoever needs to dig: folded away by default. */
function RawDiff({ open, onToggle, oldValue, newValue }: { open: boolean; onToggle: () => void; oldValue: string | null; newValue: string | null }) {
  const parse = (v: string | null) => {
    try { return v ? JSON.parse(v) : null; } catch { return v; }
  };
  const oldData = parse(oldValue);
  const newData = parse(newValue);
  const diff = useMemo(
    () => (open ? new Differ({ detectCircular: true, maxDepth: Infinity, showModifications: true, arrayDiffMethod: "lcs" }).diff(oldData, newData) : null),
    [open, oldValue, newValue], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const copy = (obj: unknown, label: string) => {
    void navigator.clipboard.writeText(JSON.stringify(obj, null, 2));
    toast.success(trNow("{what} copied", { what: trNow(label) }));
  };
  return (
    <section>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="mr-auto inline-flex h-10 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <T>Details</T>
          <ChevronDown className={cn("size-4 transition-transform duration-300", open && "rotate-180")} />
        </button>
        {open && (
          <>
            <Button variant="outline" className="h-9 rounded-full px-4" disabled={!oldData} onClick={() => copy(oldData, "Before")}>
              <Copy className="size-4" /> <T>Copy before</T>
            </Button>
            <Button variant="outline" className="h-9 rounded-full px-4" disabled={!newData} onClick={() => copy(newData, "After")}>
              <Copy className="size-4" /> <T>Copy after</T>
            </Button>
          </>
        )}
      </div>
      {open && diff && (
        <div className="karas-diff karas-page-in mt-3 overflow-hidden rounded-[20px] border bg-card text-xs">
          <Viewer diff={diff} indent={2} lineNumbers={true} highlightInlineDiff={true} inlineDiffOptions={{ mode: "word", wordSeparator: " " }} />
        </div>
      )}
    </section>
  );
}
