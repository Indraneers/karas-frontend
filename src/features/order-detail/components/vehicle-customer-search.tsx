import { Input } from "@/components/ui/input";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { History, Search, User, X } from "lucide-react";
import React, { useState } from "react";
import { getCustomers } from "@/features/customer/api/customer";
import { getVehicles } from "@/features/vehicle/api/vehicle";
import { useInfiniteSearch } from "@/hooks/use-infinite-search";
import { usePosStore } from "@/features/pos/store/pos";
import { CustomerDto } from "@/features/customer/types/customer.dto";
import { VehicleDto } from "@/features/vehicle/types/vehicle.dto";
import { getVehicleIcon } from "@/features/vehicle/utils/vehicle";
import { SalesHistorySheet } from "@/features/sale/components/sales-history";
import { useT } from "@/lib/i18n";

type HistoryTarget =
  | { kind: "customer"; customer: CustomerDto }
  | { kind: "vehicle"; vehicle: VehicleDto };

/**
 * One box for plate, name or phone. Picking a vehicle attaches it and its
 * owner; picking a customer attaches only them. The clock button on a row opens
 * that customer's / vehicle's history without touching the sale.
 */
export function VehicleCustomerSearch({ className, variant }: { className?: string; variant?: "dashed" }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [history, setHistory] = useState<HistoryTarget | null>(null);

  const vehicleQuery = useInfiniteSearch({ getEntity: getVehicles, key: ["vehicles"] });
  const customerQuery = useInfiniteSearch({ getEntity: getCustomers, key: ["customers"] });

  function setQuery(q: string) {
    setText(q);
    vehicleQuery.setQ(q);
    customerQuery.setQ(q);
  }

  function done() {
    setQuery("");
    setOpen(false);
  }

  const typing = text.trim() !== "";
  const loading = typing && (vehicleQuery.isLoading || customerQuery.isLoading);
  const vehicles = vehicleQuery.data?.pages.flatMap((p) => p.content) ?? [];
  const customers = customerQuery.data?.pages.flatMap((p) => p.content) ?? [];
  const none = typing && !loading && vehicles.length === 0 && customers.length === 0;

  return (
    <div
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node) && !(e.relatedTarget as HTMLElement)?.closest?.("[data-pos-search]")) {
          setOpen(false);
        }
      }}
    >
      <Popover open={open}>
        <PopoverAnchor>
          <div className={cn("relative", className)}>
            {variant === "dashed" ? (
              <User
                className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.8}
              />
            ) : (
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.8}
              />
            )}
            <Input
              className={cn(
                "pl-9 pr-9",
                variant === "dashed" && "h-14 rounded-2xl border-dashed border-foreground/25 bg-transparent pl-11 text-[15px] hover:border-foreground/40 focus-visible:border-solid focus-visible:bg-card"
              )}
              value={text}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
              placeholder={variant === "dashed" ? "Add customer or plate" : "Plate, name or phone"}
            />
            {text && (
              <button
                type="button"
                aria-label="Clear"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </PopoverAnchor>
        <PopoverContent
          data-pos-search
          align="start"
          className="w-[var(--radix-popover-trigger-width)] min-w-[360px] rounded-xl p-1"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div className="max-h-[360px] overflow-y-auto">
            {!typing && (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                Type a plate, a name or a phone number
              </p>
            )}

            {loading && (
              <div className="space-y-1 p-1">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3 p-2">
                    <Skeleton className="size-9 rounded-lg" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-3 w-40" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {none && (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                Nothing matches “{text.trim()}”
              </p>
            )}

            {typing && !loading && vehicles.length > 0 && (
              <Group label="Vehicles" more={vehicleQuery.hasNextPage ? () => void vehicleQuery.fetchNextPage?.() : undefined}>
                {vehicles.map((v) => (
                  <ResultRow
                    key={v.id}
                    icon={<span className="[&_svg]:size-[18px]">{getVehicleIcon(v.vehicleType)}</span>}
                    primary={<span className="font-mono font-semibold">{v.plateNumber && v.plateNumber !== "-" ? v.plateNumber : "No plate"}</span>}
                    secondary={[v.makeAndModel !== "-" ? v.makeAndModel : null, v.customer?.name].filter(Boolean).join(" · ")}
                    onPick={() => {
                      usePosStore.getState().setVehicleAndCustomer(v);
                      done();
                    }}
                    onHistory={() => {
                      setHistory({ kind: "vehicle", vehicle: v });
                      setOpen(false);
                    }}
                    historyLabel={t("history.open")}
                  />
                ))}
              </Group>
            )}

            {typing && !loading && customers.length > 0 && (
              <Group label="Customers" more={customerQuery.hasNextPage ? () => void customerQuery.fetchNextPage?.() : undefined}>
                {customers.map((c) => (
                  <ResultRow
                    key={c.id}
                    icon={<User className="size-[18px]" strokeWidth={1.8} />}
                    primary={<span className="font-medium">{c.name}</span>}
                    secondary={c.contact || "No phone"}
                    onPick={() => {
                      usePosStore.getState().setCustomer(c);
                      done();
                    }}
                    onHistory={() => {
                      setHistory({ kind: "customer", customer: c });
                      setOpen(false);
                    }}
                    historyLabel={t("history.open")}
                  />
                ))}
              </Group>
            )}
          </div>
        </PopoverContent>
      </Popover>

      {history?.kind === "customer" && (
        <SalesHistorySheet
          open
          onOpenChange={(o) => !o && setHistory(null)}
          customerId={history.customer.id}
          title={history.customer.name}
          subtitle={[history.customer.contact, t("history.customerSub")].filter(Boolean).join(" · ")}
        />
      )}
      {history?.kind === "vehicle" && (
        <SalesHistorySheet
          open
          onOpenChange={(o) => !o && setHistory(null)}
          vehicleId={history.vehicle.id}
          title={history.vehicle.plateNumber && history.vehicle.plateNumber !== "-" ? history.vehicle.plateNumber : history.vehicle.makeAndModel}
          subtitle={[history.vehicle.makeAndModel, history.vehicle.customer?.name].filter(Boolean).join(" · ")}
        />
      )}
    </div>
  );
}

function Group({ label, children, more }: { label: string; children: React.ReactNode; more?: () => void }) {
  return (
    <div className="py-1">
      <div className="px-2.5 pb-1 pt-1.5 text-xs text-muted-foreground">{label}</div>
      {children}
      {more && (
        <button
          type="button"
          onClick={more}
          className="w-full rounded-lg px-2.5 py-2 text-left text-[13px] text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          Show more
        </button>
      )}
    </div>
  );
}

function ResultRow({
  icon,
  primary,
  secondary,
  onPick,
  onHistory,
  historyLabel,
}: {
  icon: React.ReactNode;
  primary: React.ReactNode;
  secondary: string;
  onPick: () => void;
  onHistory: () => void;
  historyLabel: string;
}) {
  return (
    <div className="group flex items-center gap-1 rounded-lg hover:bg-secondary">
      <button type="button" onClick={onPick} className="flex min-w-0 flex-1 items-center gap-3 p-2 text-left">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-foreground/80 group-hover:bg-card">
          {icon}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm text-foreground">{primary}</span>
          <span className="truncate text-xs text-muted-foreground">{secondary || "—"}</span>
        </span>
      </button>
      <button
        type="button"
        onClick={onHistory}
        className="mr-1 flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs text-muted-foreground hover:bg-card hover:text-foreground"
      >
        <History className="size-3.5" />
        {historyLabel}
      </button>
    </div>
  );
}
