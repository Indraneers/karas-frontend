import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { getSales } from "../api/sale";
import { getTotal } from "../utils/sale";
import { SaleResponseDto } from "../types/sale.dto";
import { StatusEnum } from "../types/sale";
import type { Item } from "../types/item";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";
import { dateKm, trNow, useLang, useT, useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ChevronRight, Receipt } from "lucide-react";
import { StatusBadge } from "./status-badge";

const money = (cents: number) => (cents < 0 ? "−$" : "$") + convertRawCurrencyToDisplayCurrency(Math.abs(cents));

export function saleTotal(s: SaleResponseDto): number {
  return getTotal({
    items: s.items as unknown as Item[],
    maintenanceServices: s.maintenance ? s.maintenance.services : [],
    discount: s.discount,
  });
}

/** Odometer for a sale: the sale's own reading, else the old maintenance one. */
export function saleMileage(s: SaleResponseDto): number | null {
  if (s.mileage != null) return s.mileage;
  const m = s.maintenance?.mileage;
  return m && m > 0 ? m : null;
}

/** "ATF DEX III + 2 more": the first line, then a count. */
function itemsSummary(s: SaleResponseDto): string {
  const names = [
    ...s.items.map((i) => i.unit?.product?.name || i.unit?.name || trNow("Item")),
    ...(s.maintenance?.services ?? []).map((m) => m.service?.name ?? trNow("Service")),
  ];
  if (!names.length) return "—";
  return names.length > 1 ? `${names[0]} ${trNow("+{n} more", { n: names.length - 1 })}` : names[0];
}

/** "GR-00000207" → "GR-207": short enough to read aloud. */
const shortId = (id: string) => id.replace(/^([A-Z]+-)0+(?=\d)/, "$1");

export interface SalesHistoryFilter {
  customerId?: string;
  vehicleId?: string;
}

function useSalesHistory({ customerId, vehicleId }: SalesHistoryFilter) {
  return useInfiniteQuery({
    queryKey: ["sales-history", { customerId, vehicleId }],
    queryFn: ({ pageParam }) => getSales({ customerId, vehicleId, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last, _all, lastPage) =>
      last.last === false || (last.totalPages && lastPage + 1 < last.totalPages)
        ? lastPage + 1
        : undefined,
    enabled: !!(customerId || vehicleId),
  });
}

/**
 * Every past sale of a customer or a vehicle, newest first.
 * For a vehicle it doubles as the mileage log: each row shows the odometer
 * at that visit and how far it was driven since the visit before.
 */
export function SalesHistory({ customerId, vehicleId }: SalesHistoryFilter) {
  const query = useSalesHistory({ customerId, vehicleId });
  const sales = (query.data?.pages ?? []).flatMap((p) => p.content);
  const vehicleMode = !!vehicleId;
  const t = useT();
  const tr = useTr();
  const lang = useLang((s) => s.lang);
  const dateOpts = lang === "km" ? { locale: dateKm } : undefined;

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-16 rounded-xl bg-muted/60 animate-pulse" />
        ))}
      </div>
    );
  }
  if (query.isError) {
    return <p className="text-sm text-destructive">{tr("Couldn't load sales.")}</p>;
  }
  if (sales.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center">
        <span className="grid size-10 place-items-center rounded-full bg-secondary text-muted-foreground">
          <Receipt className="size-5" strokeWidth={1.6} />
        </span>
        <p className="text-sm font-medium">{t("history.none")}</p>
        <p className="text-xs text-muted-foreground">{tr("Sales show up here after checkout.")}</p>
      </div>
    );
  }

  const owed = sales
    .filter((s) => s.status === StatusEnum.HOLD)
    .reduce((sum, s) => sum + Math.max(0, saleTotal(s) - (s.paidAmount ?? 0)), 0);
  const spent = sales.reduce((sum, s) => sum + saleTotal(s), 0);
  const readings = sales.map(saleMileage);

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-3 divide-x rounded-xl border bg-card text-sm">
        <Stat label={t("history.visits")} value={String(query.data?.pages[0]?.totalElements ?? sales.length)} />
        <Stat label={t("history.spent")} value={money(spent)} />
        <Stat label={t("history.owes")} value={owed ? money(owed) : "—"} danger={owed > 0} />
      </dl>

      <div className="flex flex-col gap-3">
        {groupByMonth(sales).map(([month, rows]) => (
          <section key={month}>
            <h4 className="mb-1.5 px-1 text-xs font-medium text-muted-foreground">
              {format(new Date(rows[0].createdAt), "MMMM yyyy", dateOpts)}
            </h4>
            <ol className="divide-y overflow-hidden rounded-xl border bg-card">
              {rows.map((s) => {
                const idx = sales.indexOf(s);
                const total = saleTotal(s);
                const km = readings[idx];
                // the next older sale with a reading
                const prevKm = readings.slice(idx + 1).find((r) => r != null) ?? null;
                const driven = km != null && prevKm != null ? km - prevKm : null;
                const owes = s.status === StatusEnum.HOLD ? Math.max(0, total - (s.paidAmount ?? 0)) : 0;
                const plate = !vehicleMode && s.vehicle?.plateNumber && s.vehicle.plateNumber !== "-" ? s.vehicle.plateNumber : null;
                return (
                  <li key={s.id}>
                    <Link
                      to={"/sales/" + s.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 px-3.5 py-3 transition-colors hover:bg-secondary/60 active:bg-secondary"
                    >
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="flex items-baseline gap-2 text-sm">
                          <span className="font-semibold">{format(new Date(s.createdAt), "EEE d MMM", dateOpts)}</span>
                          <span className="text-xs text-muted-foreground">{shortId(s.id)}</span>
                        </span>
                        <span className="truncate text-[13px] text-muted-foreground">
                          {plate && <span className="font-mono text-foreground">{plate} · </span>}
                          {itemsSummary(s)}
                        </span>
                        {vehicleMode && (
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {km != null ? (
                              <>
                                <span className="text-foreground">{km.toLocaleString()} km</span>
                                {driven != null && (
                                  <span className={cn(driven < 0 && "font-medium text-destructive")}>
                                    {driven < 0
                                      ? ` · ${driven.toLocaleString()} km, ${t("history.lower")}`
                                      : ` · +${driven.toLocaleString()} km ${t("history.sinceLast")}`}
                                  </span>
                                )}
                              </>
                            ) : (
                              t("history.noReading")
                            )}
                          </span>
                        )}
                      </span>
                      <span className="flex flex-col items-end gap-1">
                        <span className="text-[15px] font-semibold tabular-nums">{money(total)}</span>
                        <StatusBadge status={s.status as StatusEnum} owes={owes > 0 ? money(owes) : undefined} className="h-5 px-1.5 text-[11px]" />
                      </span>
                      <ChevronRight className="size-4 text-muted-foreground/70" />
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>

      {query.hasNextPage && (
        <Button
          variant="outline"
          className="rounded-full"
          disabled={query.isFetchingNextPage}
          onClick={() => query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? tr("Loading…") : t("history.older")}
        </Button>
      )}
    </div>
  );
}

/** Newest first, cut into months: [["2026-12", sales], ...]. */
function groupByMonth(sales: SaleResponseDto[]): [string, SaleResponseDto[]][] {
  const groups = new Map<string, SaleResponseDto[]>();
  for (const s of sales) {
    const key = format(new Date(s.createdAt), "yyyy-MM");
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  return [...groups.entries()];
}

function Stat({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 px-3 py-2.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("font-semibold tabular-nums truncate", danger && "text-destructive")}>{value}</dd>
    </div>
  );
}

export interface SalesHistorySheetProps extends SalesHistoryFilter {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
}

export function SalesHistorySheet({ open, onOpenChange, title, subtitle, ...filter }: SalesHistorySheetProps) {
  const t = useT();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[460px] sm:max-w-[460px] gap-0 p-0">
        <SheetHeader className="px-5 py-4 border-b">
          <SheetTitle className="text-xl font-semibold">{title}</SheetTitle>
          <SheetDescription className="text-xs">
            {subtitle ?? (filter.vehicleId ? t("history.vehicleSub") : t("history.customerSub"))}
          </SheetDescription>
        </SheetHeader>
        <div className="px-5 py-4 overflow-y-auto flex-1">
          {open && <SalesHistory {...filter} />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
