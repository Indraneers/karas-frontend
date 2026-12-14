import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { format, startOfDay, subDays } from "date-fns";
import { getSales } from "@/features/sale/api/sale";
import { SaleResponseDto } from "@/features/sale/types/sale.dto";
import { StatusEnum } from "@/features/sale/types/sale";
import { saleTotal } from "@/features/sale/components/sales-history";
import { SaleRow } from "@/features/sale/components/sale-rows";
import { VehicleType } from "@/features/vehicle/types/vehicle";
import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";
import { Skeleton } from "@/components/ui/skeleton";
import { dateKm, T, useLang, useTr } from "@/lib/i18n";

const money = (c: number) => (c < 0 ? "−$" : "$") + convertRawCurrencyToDisplayCurrency(Math.abs(Math.round(c)));

async function salesBetween(from: Date, to: Date): Promise<SaleResponseDto[]> {
  const out: SaleResponseDto[] = [];
  for (let page = 0; page < 10; page++) {
    const p = await getSales({ page, size: 100, createdAtFrom: from, createdAtTo: to });
    out.push(...p.content);
    if (p.last || p.content.length === 0) break;
  }
  return out;
}

function summarize(sales: SaleResponseDto[]) {
  const total = sales.reduce((n, s) => n + saleTotal(s), 0);
  const held = sales.filter((s) => s.status === StatusEnum.HOLD).length;
  let litres = 0;
  const byProduct = new Map<string, number>();
  for (const s of sales)
    for (const i of s.items) {
      const base = (i.unit?.product?.baseUnit ?? '').trim().toLowerCase();
      if (i.unit?.product?.variable && (base === 'l' || base.startsWith('lit'))) {
        const l = i.quantity / 1000;
        litres += l;
        const name = i.unit.product.name;
        byProduct.set(name, (byProduct.get(name) ?? 0) + l);
      }
    }
  const lead = [...byProduct.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const vehicles = new Map<string, SaleResponseDto["vehicle"]>();
  for (const s of sales) if (s.vehicle?.id) vehicles.set(s.vehicle.id, s.vehicle);
  const motos = [...vehicles.values()].filter((v) => v.vehicleType === VehicleType.MOTORBIKE).length;
  return { count: sales.length, total, held, litres, lead, vehicles: vehicles.size, motos, avg: sales.length ? total / sales.length : 0 };
}

/** Doop "Home": today's money first, then a stat strip, then the latest sales. */
export function TodayPanel() {
  const tr = useTr();
  const lang = useLang((s) => s.lang);
  const now = new Date();
  const today = useQuery({
    queryKey: ["sales", "today", format(now, "yyyy-MM-dd")],
    queryFn: () => salesBetween(startOfDay(now), now),
    refetchInterval: 60_000,
  });
  const lastWeek = useQuery({
    queryKey: ["sales", "same-day-last-week", format(now, "yyyy-MM-dd-HH")],
    queryFn: () => salesBetween(startOfDay(subDays(now, 7)), subDays(now, 7)),
  });

  const t = today.data ? summarize(today.data) : null;
  const l = lastWeek.data ? summarize(lastWeek.data) : null;
  const delta = t && l && l.total > 0 ? Math.round(((t.total - l.total) / l.total) * 100) : null;
  const weekday = lang === "km" ? format(subDays(now, 7), "EEEE", { locale: dateKm }) : format(subDays(now, 7), "EEE");

  return (
    <div className="-mx-4 lg:-mx-6">
      <div className="px-4 pb-6 pt-2 lg:px-6">
        <div className="relative overflow-hidden rounded-[24px] bg-brand px-6 pb-7 pt-5 text-[#121211] lg:px-8">
          {/* one quiet mark of depth, no gradient wash */}
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full border-[28px] border-black/[0.05]" />
          <div className="relative text-[13px] font-semibold text-black/60">{tr("Today so far")}</div>
          <div className="relative mt-1 flex flex-wrap items-end gap-x-4 gap-y-2">
            {t ? (
              <span className="text-[56px] font-semibold leading-none tracking-[-0.035em] tabular-nums sm:text-[76px]">{money(t.total)}</span>
            ) : (
              <Skeleton className="h-16 w-72 rounded-xl bg-black/10" />
            )}
            {delta != null && (
              <span className="mb-1.5 inline-flex h-7 items-center gap-1 rounded-full bg-[#121211] px-3 text-[13px] font-semibold tabular-nums text-brand">
                {delta >= 0 ? "↑" : "↓"} {tr("{pct}% vs last {day}", { pct: Math.abs(delta), day: weekday })}
              </span>
            )}
            {t && l && l.total === 0 && <span className="mb-1.5 text-sm font-medium text-black/60">{tr("Nothing last {day} by now", { day: weekday })}</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 border-y lg:grid-cols-4 [&>*]:border-border [&>*:nth-child(odd)]:border-r lg:[&>*]:border-r lg:[&>*:last-child]:border-r-0 [&>*:nth-child(-n+2)]:border-b lg:[&>*]:border-b-0">
        <Stat label={tr("Sales")} value={t?.count} sub={t ? (t.held ? tr("{n} held", { n: t.held }) : tr("All paid")) : undefined} />
        <Stat
          label={tr("Litres sold")}
          value={t ? `${t.litres % 1 ? t.litres.toFixed(1) : t.litres} L` : undefined}
          sub={t ? (t.lead ? tr("{name} leads", { name: t.lead }) : tr("No oil yet")) : undefined}
        />
        <Stat label={tr("Motorcycles")} value={t?.motos} sub={t ? tr(t.vehicles === 1 ? "of {n} vehicle" : "of {n} vehicles", { n: t.vehicles }) : undefined} />
        <Stat
          label={tr("Average sale")}
          value={t ? money(t.avg) : undefined}
          sub={l ? (l.count ? tr("{money} last {day}", { money: money(l.avg), day: weekday }) : tr("None last {day}", { day: weekday })) : undefined}
        />
      </div>

      <LatestSales sales={today.data} loading={today.isLoading} />
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value?: React.ReactNode; sub?: string }) {
  return (
    <div className="flex flex-col gap-1 px-4 py-5 lg:px-6">
      <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      {value === undefined ? (
        <Skeleton className="h-9 w-24 rounded-lg" />
      ) : (
        <span className="text-[34px] font-semibold leading-tight tracking-tight tabular-nums">{value}</span>
      )}
      <span className="min-h-5 truncate text-[13px] text-muted-foreground">{sub}</span>
    </div>
  );
}

function LatestSales({ sales, loading }: { sales?: SaleResponseDto[]; loading: boolean }) {
  const rows = (sales ?? []).slice(0, 8);
  return (
    <section>
      <div className="flex items-center justify-between px-4 pb-3 pt-6 lg:px-6">
        <h2 className="text-lg font-semibold tracking-tight"><T>Latest sales</T></h2>
        <Link to="/sales" className="text-sm text-muted-foreground hover:text-foreground">
          <T>See all</T>
        </Link>
      </div>
      <div className="border-t">
        {loading &&
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex h-[60px] items-center gap-4 border-b px-4 lg:px-6">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="size-10 rounded-xl" />
              <Skeleton className="h-4 w-48" />
            </div>
          ))}
        {!loading && rows.length === 0 && (
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="text-sm text-muted-foreground"><T>No sales yet today.</T></span>
            <Link to="/pos" className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground">
              <T>Start a sale</T>
            </Link>
          </div>
        )}
        {rows.map((s) => (
          <SaleRow key={s.id} sale={s} />
        ))}
      </div>
    </section>
  );
}
