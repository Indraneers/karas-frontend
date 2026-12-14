import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { format, startOfDay, subDays } from "date-fns";
import { getSales } from "@/features/sale/api/sale";
import { SaleResponseDto } from "@/features/sale/types/sale.dto";
import { StatusEnum } from "@/features/sale/types/sale";
import { saleTotal } from "@/features/sale/components/sales-history";
import { StatusBadge } from "@/features/sale/components/status-badge";
import { getVehicleIcon } from "@/features/vehicle/utils/vehicle";
import { VehicleType } from "@/features/vehicle/types/vehicle";
import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const money = (c: number) => (c < 0 ? "−$" : "$") + convertRawCurrencyToDisplayCurrency(Math.abs(Math.round(c)));
const shown = (s?: string | null) => (s && s.trim() && s !== "-" ? s : null);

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
      if (i.unit?.product?.variable) {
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
  const weekday = format(subDays(now, 7), "EEE");

  return (
    <div className="-mx-4 lg:-mx-6">
      <div className="px-4 pb-8 pt-4 lg:px-6">
        <div className="text-[13px] font-medium text-muted-foreground">Today so far</div>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {t ? (
            <span className="text-[56px] font-semibold leading-none tracking-[-0.035em] tabular-nums sm:text-[72px]">{money(t.total)}</span>
          ) : (
            <Skeleton className="h-16 w-72 rounded-xl" />
          )}
          {delta != null && (
            <span className={cn("text-[15px] font-semibold tabular-nums", delta >= 0 ? "text-success" : "text-destructive")}>
              {delta >= 0 ? "+" : "−"}
              {Math.abs(delta)}% vs last {weekday}
            </span>
          )}
          {t && l && l.total === 0 && <span className="text-sm text-muted-foreground">Nothing last {weekday} by now</span>}
        </div>
      </div>

      <div className="grid grid-cols-2 border-y lg:grid-cols-4 [&>*]:border-border [&>*:nth-child(odd)]:border-r lg:[&>*]:border-r lg:[&>*:last-child]:border-r-0 [&>*:nth-child(-n+2)]:border-b lg:[&>*]:border-b-0">
        <Stat label="Sales" value={t?.count} sub={t ? (t.held ? `${t.held} held` : "All paid") : undefined} />
        <Stat
          label="Litres sold"
          value={t ? `${t.litres % 1 ? t.litres.toFixed(1) : t.litres} L` : undefined}
          sub={t ? (t.lead ? `${t.lead} leads` : "No oil yet") : undefined}
        />
        <Stat label="Motorcycles" value={t?.motos} sub={t ? `of ${t.vehicles} vehicle${t.vehicles === 1 ? "" : "s"}` : undefined} />
        <Stat
          label="Average sale"
          value={t ? money(t.avg) : undefined}
          sub={l ? (l.count ? `${money(l.avg)} last ${weekday}` : `None last ${weekday}`) : undefined}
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
        <h2 className="text-lg font-semibold tracking-tight">Latest sales</h2>
        <Link to="/sales" className="text-sm text-muted-foreground hover:text-foreground">
          See all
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
            <span className="text-sm text-muted-foreground">No sales yet today.</span>
            <Link to="/pos" className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground">
              Start a sale
            </Link>
          </div>
        )}
        {rows.map((s) => {
          const plate = shown(s.vehicle?.plateNumber);
          const model = shown(s.vehicle?.makeAndModel);
          const items = s.items.map((i) => i.unit?.product?.name).filter(Boolean);
          const owes = s.status === StatusEnum.HOLD ? Math.max(0, saleTotal(s) - (s.paidAmount ?? 0)) : 0;
          return (
            <Link
              key={s.id}
              to="/sales/$saleId"
              params={{ saleId: s.id }}
              className="grid h-[60px] grid-cols-[56px_40px_minmax(0,1fr)_auto_96px] items-center gap-4 border-b px-4 transition-colors hover:bg-background lg:grid-cols-[64px_40px_minmax(0,1fr)_minmax(0,260px)_auto_104px] lg:px-6"
            >
              <span className="text-[13px] text-muted-foreground tabular-nums">{format(new Date(s.createdAt), "HH:mm")}</span>
              <span className="grid size-10 place-items-center rounded-xl bg-secondary [&_svg]:size-5">{getVehicleIcon(s.vehicle?.vehicleType)}</span>
              <span className="flex min-w-0 flex-col">
                <span className={cn("truncate text-[15px] font-semibold", plate && "font-mono")}>{plate ?? model ?? "Walk-in"}</span>
                <span className="truncate text-[13px] text-muted-foreground">{[s.customer?.name, plate ? model : null].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="hidden truncate text-[13px] text-muted-foreground lg:block">
                {items.slice(0, 2).join(", ")}
                {items.length > 2 && ` +${items.length - 2}`}
              </span>
              <StatusBadge status={s.status as StatusEnum} owes={owes ? money(owes) : undefined} />
              <span className="text-right text-[15px] font-semibold tabular-nums">{money(saleTotal(s))}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
