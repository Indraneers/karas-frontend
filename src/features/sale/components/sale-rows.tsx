import { Link } from "@tanstack/react-router";
import { format, isToday } from "date-fns";
import { useInfiniteQuery } from "@tanstack/react-query";
import { getSales } from "../api/sale";
import { SaleResponseDto } from "../types/sale.dto";
import { StatusEnum } from "../types/sale";
import { saleTotal } from "./sales-history";
import { StatusBadge } from "./status-badge";
import { getVehicleIcon } from "@/features/vehicle/utils/vehicle";
import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { dateKm, useLang, useT, useTr } from "@/lib/i18n";

const money = (c: number) => (c < 0 ? "−$" : "$") + convertRawCurrencyToDisplayCurrency(Math.abs(Math.round(c)));
const shown = (s?: string | null) => (s && s.trim() && s !== "-" ? s : null);

/** One sale as a row: when · vehicle · items · status · total. Same everywhere. */
export function SaleRow({ sale: s, showVehicle = true, showCustomer = true }: { sale: SaleResponseDto; showVehicle?: boolean; showCustomer?: boolean }) {
  const plate = shown(s.vehicle?.plateNumber);
  const model = shown(s.vehicle?.makeAndModel);
  const items = [
    ...s.items.map((i) => i.unit?.product?.name),
    ...(s.maintenance?.services ?? []).map((m) => m.service?.name),
  ].filter(Boolean);
  const total = saleTotal(s);
  const owes = s.status === StatusEnum.HOLD ? Math.max(0, total - (s.paidAmount ?? 0)) : 0;
  const d = new Date(s.createdAt);
  const tr = useTr();
  const lang = useLang((st) => st.lang);
  const walkIn = tr("Walk-in");
  return (
    <Link
      to="/sales/$saleId"
      params={{ saleId: s.id }}
      className={cn(
        "grid min-h-[60px] items-center gap-4 border-b px-4 py-2 transition-colors hover:bg-background lg:px-6",
        showVehicle
          ? "grid-cols-[64px_40px_minmax(0,1fr)_auto_96px] lg:grid-cols-[72px_40px_minmax(0,1fr)_minmax(0,260px)_auto_104px]"
          : "grid-cols-[88px_minmax(0,1fr)_auto_96px]"
      )}
    >
      <span className="flex flex-col text-[13px] leading-tight tabular-nums text-muted-foreground">
        {isToday(d) ? format(d, "HH:mm") : format(d, "d MMM", lang === "km" ? { locale: dateKm } : undefined)}
        {!showVehicle && <span className="font-mono text-[11px] text-muted-foreground/80">{s.id}</span>}
      </span>
      {showVehicle && (
        <>
          <span className="grid size-10 place-items-center rounded-xl bg-secondary [&_svg]:size-5">{getVehicleIcon(s.vehicle?.vehicleType)}</span>
          <span className="flex min-w-0 flex-col">
            <span className={cn("truncate text-[15px] font-semibold", plate && "font-mono")}>{plate ?? model ?? walkIn}</span>
            <span className="truncate text-[13px] text-muted-foreground">{[showCustomer && s.customer?.name && s.customer.name !== (plate ?? model ?? "Walk-in") ? s.customer.name : null, plate ? model : null].filter(Boolean).join(" · ") || (plate ? "" : tr("No plate"))}</span>
          </span>
        </>
      )}
      <span title={items.join("\n")} className={cn("truncate text-[13px] text-muted-foreground", showVehicle && "hidden lg:block", !showVehicle && "text-sm text-foreground")}>
        {items.length ? items[0] : "—"}
        {items.length > 1 && <span className="text-muted-foreground"> {tr("+{n} more", { n: items.length - 1 })}</span>}
        {!showVehicle && s.mileage ? <span className="text-muted-foreground"> · {s.mileage.toLocaleString()} km</span> : null}
      </span>
      <StatusBadge status={s.status as StatusEnum} owes={owes ? money(owes) : undefined} />
      <span className="text-right text-[15px] font-semibold tabular-nums">{money(total)}</span>
    </Link>
  );
}

/** Paged sale history for a customer or a vehicle. */
export function SaleHistory({
  filter,
  showVehicle = true,
  title,
}: {
  filter: { customerId?: string; vehicleId?: string };
  showVehicle?: boolean;
  title?: string;
}) {
  // on a customer's own page their name on every row is noise
  const showCustomer = !filter.customerId;
  const q = useInfiniteQuery({
    queryKey: ["sales", "history", filter],
    queryFn: ({ pageParam }) => getSales({ page: pageParam, size: 20, ...filter }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.number + 1),
  });
  const rows = q.data?.pages.flatMap((p) => p.content) ?? [];
  const total = q.data?.pages[0]?.totalElements;
  const t = useT();
  const tr = useTr();
  return (
    <section>
      <div className="flex items-baseline gap-2 px-4 pb-3 lg:px-6">
        <h2 className="text-lg font-semibold tracking-tight">{title ?? t("nav.sales")}</h2>
        {total != null && <span className="text-sm tabular-nums text-muted-foreground">{total}</span>}
      </div>
      <div className="border-t">
        {q.isLoading &&
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex h-[60px] items-center gap-4 border-b px-4 lg:px-6">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-4 w-56" />
              <Skeleton className="ml-auto h-4 w-16" />
            </div>
          ))}
        {!q.isLoading && rows.length === 0 && <div className="px-6 py-12 text-center text-sm text-muted-foreground">{t("history.none")}</div>}
        {rows.map((s) => (
          <SaleRow key={s.id} sale={s} showVehicle={showVehicle} showCustomer={showCustomer} />
        ))}
      </div>
      {q.hasNextPage && (
        <div className="flex justify-center py-4">
          <Button variant="outline" className="h-9 rounded-full px-4" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
            {q.isFetchingNextPage ? tr("Loading…") : tr("Show more")}
          </Button>
        </div>
      )}
    </section>
  );
}
