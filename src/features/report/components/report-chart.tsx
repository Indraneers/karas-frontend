import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/charts";
import { formatMoney } from "@/features/currency/utils/currency";
import { dateKm, useLang, useTr } from "@/lib/i18n";
import { Bucket, ReportPoint } from "../types/report";
import { bucketLabel } from "../utils/report";

/** Sold per day, week or month. Empty buckets stay on the axis so quiet days show. */
export function ReportChart({ points, bucket }: { points: ReportPoint[]; bucket: Bucket }) {
  const tr = useTr();
  const { lang } = useLang();
  const loc = lang === "km" ? { locale: dateKm } : undefined;
  const data = points.map((p) => ({ ...p, label: bucketLabel(p.start, bucket, loc), dollars: p.amount / 100 }));
  const config = { dollars: { label: tr("Total sold"), color: "var(--chart-1)" } } satisfies ChartConfig;

  return (
    <ChartContainer config={config} className="h-[240px] w-full print:h-[200px]">
      <BarChart data={data} margin={{ left: 4, right: 4, top: 8 }} maxBarSize={44}>
        <CartesianGrid vertical={false} strokeOpacity={0.4} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={18} className="text-xs" />
        <YAxis tickLine={false} axisLine={false} width={52} className="text-xs"
          tickFormatter={(v) => (v >= 1000 ? `$${ Math.round(v / 100) / 10 }k` : `$${ v }`)} />
        <ChartTooltip
          cursor={{ fillOpacity: 0.4 }}
          content={
            <ChartTooltipContent
              className="w-[180px]"
              labelFormatter={(_, p) => {
                const pt = p?.[0]?.payload as (typeof data)[number] | undefined;
                return pt ? `${ pt.label } · ${ tr(pt.documents === 1 ? "{n} sale" : "{n} sales", { n: pt.documents }) }` : "";
              }}
              formatter={(_, __, item) => (
                <span className="font-semibold tabular-nums">{formatMoney((item.payload as ReportPoint).amount)}</span>
              )}
            />
          }
        />
        <Bar dataKey="dollars" fill="var(--color-dollars)" radius={[6, 6, 2, 2]} />
      </BarChart>
    </ChartContainer>
  );
}
