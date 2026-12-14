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
import { Gauge } from "lucide-react";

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

function itemsSummary(s: SaleResponseDto): string {
  const parts = [
    ...s.items.map((i) => {
      const name = i.unit?.product?.name || i.unit?.name || trNow("Item");
      const qty = Math.round((i.quantity / (i.unit?.toBaseUnit || 1000)) * 100) / 100;
      return qty !== 1 ? `${name} ×${qty}` : name;
    }),
    ...(s.maintenance?.services ?? []).map((m) => m.service?.name ?? trNow("Service")),
  ];
  return parts.join(", ") || "—";
}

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
      <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
        {t("history.none")}
      </p>
    );
  }

  const owed = sales
    .filter((s) => s.status === StatusEnum.HOLD)
    .reduce((sum, s) => sum + Math.max(0, saleTotal(s) - (s.paidAmount ?? 0)), 0);
  const spent = sales.reduce((sum, s) => sum + saleTotal(s), 0);
  const readings = sales.map(saleMileage);

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-3 rounded-xl border divide-x text-sm">
        <Stat label={t("history.visits")} value={String(query.data?.pages[0]?.totalElements ?? sales.length)} />
        <Stat label={t("history.spent")} value={money(spent)} />
        <Stat label={t("history.owes")} value={owed ? money(owed) : "—"} danger={owed > 0} />
      </dl>

      <ol className="flex flex-col">
        {sales.map((s, idx) => {
          const total = saleTotal(s);
          const km = readings[idx];
          // the next older sale with a reading
          const prevKm = readings.slice(idx + 1).find((r) => r != null) ?? null;
          const driven = km != null && prevKm != null ? km - prevKm : null;
          const owes = s.status === StatusEnum.HOLD ? Math.max(0, total - (s.paidAmount ?? 0)) : 0;
          return (
            <li key={s.id} className="border-t first:border-t-0">
              <Link
                to={"/sales/" + s.id}
                className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 px-1 py-3 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <span className="flex items-baseline gap-2 min-w-0">
                  <span className="font-medium">{format(new Date(s.createdAt), "d MMM yyyy", dateOpts)}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">{s.id}</span>
                </span>
                <span className="text-right font-semibold tabular-nums">{money(total)}</span>

                <span className="text-sm text-muted-foreground truncate">
                  {!vehicleMode && s.vehicle?.plateNumber ? `${s.vehicle.plateNumber} · ` : ""}
                  {itemsSummary(s)}
                </span>
                <span className="text-right text-xs">
                  {owes > 0 ? (
                    <span className="font-semibold text-destructive">{t("history.owes")} {money(owes)}</span>
                  ) : s.status === StatusEnum.HOLD ? (
                    <span className="text-muted-foreground">{t("history.held")}</span>
                  ) : (
                    <span className="text-muted-foreground">{t("history.paid")}</span>
                  )}
                </span>

                {vehicleMode && (
                  <span className="col-span-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Gauge className="size-3.5" strokeWidth={1.8} />
                    {km != null ? (
                      <>
                        <span className="font-mono text-foreground">{km.toLocaleString()} km</span>
                        {driven != null && (
                          <span className={cn(driven < 0 && "text-destructive font-medium")}>
                            {driven < 0
                              ? `${driven.toLocaleString()} km · ${t("history.lower")}`
                              : `+${driven.toLocaleString()} km ${t("history.sinceLast")}`}
                          </span>
                        )}
                      </>
                    ) : (
                      <span>{t("history.noReading")}</span>
                    )}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>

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
