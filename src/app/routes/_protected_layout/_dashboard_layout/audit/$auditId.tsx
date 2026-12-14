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
import { Copy } from "lucide-react";
import { AuditAction } from "@/features/audit/utils/action";
import { Facts } from "@/features/sale/components/sale-detail";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { dateKm, T, trNow, useLang, useTr } from "@/lib/i18n";

export const Route = createFileRoute(
  "/_protected_layout/_dashboard_layout/audit/$auditId",
)({
  component: () => <AuditDetailPage />,
});

export function AuditDetailPage() {
  const { auditId } = Route.useParams();
  const tr = useTr();
  const lang = useLang((s) => s.lang);

  const { data, isLoading } = useQuery({
    queryKey: ["audit", auditId],
    queryFn: () => getAuditById(auditId),
  });

  const oldData = data?.oldValue ? JSON.parse(data.oldValue) : null;
  const newData = data?.newValue ? JSON.parse(data.newValue) : null;

  const differ = new Differ({
    detectCircular: true,
    maxDepth: Infinity,
    showModifications: true,
    arrayDiffMethod: "lcs",
  });

  const diff = differ.diff(oldData, newData);

  const copyToClipboard = (obj: unknown, label: string) => {
    void navigator.clipboard.writeText(JSON.stringify(obj, null, 2));
    toast.success(trNow("{what} copied", { what: trNow(label) }));
  };

  return (
    <Section className="pb-12">
      <SectionHeader className="justify-start gap-2">
        <Link to="/audit" className="text-sm text-muted-foreground hover:text-foreground"><T>Activity</T></Link>
        <span className="text-muted-foreground/50">/</span>
        <TypographyH1 className="truncate">{data?.resourceName ?? <T>Change</T>}</TypographyH1>
      </SectionHeader>
      <SectionContent className="space-y-8 pt-2">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section>
            {data ? <AuditAction name={data.name} /> : <Skeleton className="h-6 w-20" />}
            <div className="mt-3 text-[34px] font-semibold leading-tight tracking-tight">{data?.resourceName ?? <Skeleton className="h-9 w-72" />}</div>
            <div className="mt-1 text-sm text-muted-foreground">
              {data ? `${data.user.username} · ${format(data.timestamp, lang === "km" ? "EEEE d MMM yyyy, h:mm a" : "EEE d MMM yyyy, h:mm a", lang === "km" ? { locale: dateKm } : undefined)}` : ""}
            </div>
          </section>
          <aside className="rounded-[20px] border bg-card p-5">
            <Facts
              rows={[
                [tr("Area"), data?.service ? tr(data.service.charAt(0) + data.service.slice(1).toLowerCase()) : "—"],
                [tr("Request"), data ? <span className="font-mono text-xs">{data.httpMethod} {data.requestUrl}</span> : "—"],
                [tr("By"), data?.user.username ?? "—"],
              ]}
            />
          </aside>
        </div>

        <section>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="mr-auto text-lg font-semibold tracking-tight"><T>What changed</T></h2>
            {!isLoading && (
              <>
                <Button variant="outline" className="h-9 rounded-full px-4" disabled={!oldData} onClick={() => copyToClipboard(oldData, "Before")}>
                  <Copy className="size-4" /> <T>Copy before</T>
                </Button>
                <Button variant="outline" className="h-9 rounded-full px-4" disabled={!newData} onClick={() => copyToClipboard(newData, "After")}>
                  <Copy className="size-4" /> <T>Copy after</T>
                </Button>
              </>
            )}
          </div>
          {isLoading ? (
            <div className="flex flex-col gap-1">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-6" />
              ))}
            </div>
          ) : (
            <div className="karas-diff overflow-hidden rounded-[20px] border bg-card text-xs">
              <Viewer
                diff={diff}
                indent={2}
                lineNumbers={true}
                highlightInlineDiff={true}
                inlineDiffOptions={{ mode: "word", wordSeparator: " " }}
              />
            </div>
          )}
        </section>
      </SectionContent>
    </Section>
  );
}
