import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { Box, ChevronRight, Pencil, Phone, Printer, Wrench } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Sale, StatusEnum } from "../types/sale";
import { Item } from "../types/item";
import { getServicesTotal, getSubtotal, getTotal, calculateUnitItemTotalCost } from "../utils/sale";
import { paySale } from "../api/sale";
import { StatusBadge } from "./status-badge";
import { itemCount } from "@/features/pos/store/pos";
import { getVehicleIcon } from "@/features/vehicle/utils/vehicle";
import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";
import { Button } from "@/components/ui/button";
import { openInNewTab } from "@/lib/link";
import { cn } from "@/lib/utils";
import { dateKm, T, trNow, useLang, useTr } from "@/lib/i18n";

export const money = (c: number) => (c < 0 ? "−$" : "$") + convertRawCurrencyToDisplayCurrency(Math.abs(Math.round(c)));
const shown = (s?: string | null) => (s && s.trim() && s !== "-" ? s : null);

/** A sale on one page: what it cost, what was sold, who and which car. */
export function SaleDetail({ sale }: { sale: Sale }) {
  const services = sale.maintenance?.services ?? [];
  const subtotal = getSubtotal({ items: sale.items, maintenanceServices: services });
  const total = getTotal({ items: sale.items, maintenanceServices: services, discount: sale.discount });
  const held = sale.status === StatusEnum.HOLD;
  const paid = held ? Math.min(sale.paidAmount ?? 0, total) : total;
  const owes = Math.max(0, total - paid);
  const odo = sale.mileage ?? (sale.maintenance?.mileage || null);
  const tr = useTr();
  const lang = useLang((s) => s.lang);
  const dateOpts = lang === "km" ? { locale: dateKm } : undefined;
  const lines = sale.items.length + services.length;

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-8">
        {/* money first */}
        <section className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              {tr("Total")}
              <StatusBadge status={sale.status} owes={held && owes ? money(owes) : undefined} />
            </div>
            <div className="mt-1 text-[56px] font-semibold leading-none tracking-[-0.035em] tabular-nums">{money(total)}</div>
            <div className="mt-2 text-sm text-muted-foreground">
              {held ? (
                <>
                  {tr("{amount} paid", { amount: money(paid) })} · <span className="font-medium text-warning">{tr("{amount} still owed", { amount: money(owes) })}</span>
                  {sale.dueAt && <> · {tr("due {date}", { date: format(new Date(sale.dueAt), "d MMM", dateOpts) })}</>}
                </>
              ) : (
                <>{tr("Paid in full")}{sale.paymentType ? ` · ${sale.paymentType === "BANK" ? tr("Bank") : tr("Cash")}` : ""}</>
              )}
            </div>
          </div>
          <Actions sale={sale} owes={owes} />
        </section>

        {/* what was sold */}
        <section>
          <h2 className="mb-1 text-lg font-semibold tracking-tight">
            {lines === 1 ? tr("1 line") : tr("{n} lines", { n: lines })}
          </h2>
          <ul className="border-t">
            {sale.items.map((i) => (
              <ItemRow key={i.id} item={i} />
            ))}
            {services.map((s) => (
              <li key={s.id} className="flex items-center gap-4 border-b py-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary">
                  <Wrench className="size-4" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-semibold">{s.service.name}</div>
                  <div className="text-[13px] text-muted-foreground">
                    {tr("Labour")} · {money(s.price)}
                    {s.discount > 0 && <span className="text-success"> −{money(s.discount)}</span>}
                  </div>
                </div>
                <span className="text-right text-[15px] font-semibold tabular-nums">{money(s.price - s.discount)}</span>
              </li>
            ))}
            {sale.items.length + services.length === 0 && (
              <li className="border-b py-8 text-center text-sm text-muted-foreground">{tr("Nothing on this sale.")}</li>
            )}
          </ul>
          <dl className="ml-auto mt-4 grid max-w-sm grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted-foreground">{tr("Subtotal")}</dt>
            <dd className="text-right tabular-nums">{money(subtotal)}</dd>
            {services.length > 0 && (
              <>
                <dt className="text-muted-foreground">{tr("of which labour")}</dt>
                <dd className="text-right tabular-nums text-muted-foreground">{money(getServicesTotal(services))}</dd>
              </>
            )}
            {sale.discount > 0 && (
              <>
                <dt className="text-muted-foreground">{tr("Discount")}</dt>
                <dd className="text-right tabular-nums text-success">−{money(sale.discount)}</dd>
              </>
            )}
            <dt className="border-t pt-2 text-[15px] font-semibold">{tr("Total")}</dt>
            <dd className="border-t pt-2 text-right text-[15px] font-semibold tabular-nums">{money(total)}</dd>
          </dl>
        </section>
      </div>

      {/* who and which car */}
      <aside className="space-y-4">
        <VehicleCard sale={sale} odo={odo} />
        <CustomerCard sale={sale} />
        <div className="rounded-[20px] border bg-card p-5">
          <Facts
            rows={[
              [tr("Date"), sale.createdAt ? format(new Date(sale.createdAt), "EEE d MMM yyyy, h:mm a", dateOpts) : "—"],
              [tr("Rung up by"), sale.user?.username ?? "—"],
              [tr("Payment"), sale.paymentType === "BANK" ? tr("Bank") : sale.paymentType === "CASH" ? tr("Cash") : "—"],
              ...(held && sale.dueAt ? ([[tr("Pay by"), format(new Date(sale.dueAt), "EEE d MMM yyyy", dateOpts)]] as [string, string][]) : []),
            ]}
          />
          {shown(sale.maintenance?.note) && (
            <p className="mt-4 border-t pt-4 text-sm text-muted-foreground">{sale.maintenance?.note}</p>
          )}
        </div>
      </aside>
    </div>
  );
}

function ItemRow({ item }: { item: Item }) {
  const unit = item.unit;
  const variable = unit.product.variable;
  const n = itemCount(item);
  const each = variable ? Math.round((item.price * unit.toBaseUnit) / 1000) : item.price;
  const off = variable ? Math.round((item.discount * unit.toBaseUnit) / 1000) : item.discount;
  const size = variable ? `${Math.round((unit.toBaseUnit / 1000) * 100) / 100} ${unit.product.baseUnit || "L"}` : unit.name;
  return (
    <li className="flex items-center gap-4 border-b py-3">
      <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary">
        {unit.img ? (
          <img src={unit.img} alt="" className="h-full w-full object-contain p-1 mix-blend-multiply dark:mix-blend-normal" />
        ) : (
          <Box className="size-4 text-muted-foreground/60" strokeWidth={1.5} />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="line-clamp-2 text-[15px] font-semibold leading-snug">{unit.product.name}</div>
        <div className="text-[13px] text-muted-foreground">
          {size} · {money(each)}
          {off > 0 && <span className="text-success"> −{money(off)}</span>}
        </div>
      </div>
      <span className="text-sm tabular-nums text-muted-foreground">× {n}</span>
      <span className="w-24 text-right text-[15px] font-semibold tabular-nums">
        {money(calculateUnitItemTotalCost(item.price, item.discount, item))}
      </span>
    </li>
  );
}

function Actions({ sale, owes }: { sale: Sale; owes: number }) {
  const qc = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const tr = useTr();
  const pay = useMutation({
    mutationFn: () => paySale(sale.id!),
    onSuccess: () => {
      toast.success(trNow("Marked paid in full"));
      qc.invalidateQueries({ queryKey: ["sales"] });
      qc.invalidateQueries({ queryKey: ["sale-", sale.id] });
    },
    onError: () => toast.error(trNow("Couldn't mark it paid. Try again.")),
  });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" className="h-10 rounded-full px-4" onClick={() => openInNewTab("/invoice/" + sale.id + "?print=true")}>
        <Printer className="size-4" /> <T>Print</T>
      </Button>
      <Button variant="outline" className="h-10 rounded-full px-4" asChild>
        <Link to="/sales/edit/$saleId" params={{ saleId: sale.id! }}>
          <Pencil className="size-4" /> <T>Edit</T>
        </Link>
      </Button>
      {sale.status === StatusEnum.HOLD && (
        <Button
          className={cn("h-10 rounded-full px-5", confirm ? "bg-success text-white hover:bg-success/90" : "")}
          disabled={pay.isPending}
          onBlur={() => setConfirm(false)}
          onClick={() => (confirm ? pay.mutate() : setConfirm(true))}
        >
          {confirm ? tr("Got {amount}?", { amount: money(owes) }) : tr("Mark paid")}
        </Button>
      )}
    </div>
  );
}

function VehicleCard({ sale, odo }: { sale: Sale; odo: number | null }) {
  const v = sale.vehicle;
  const plate = shown(v?.plateNumber);
  const model = shown(v?.makeAndModel);
  const tr = useTr();
  const body = (
    <>
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary [&_svg]:size-6">{getVehicleIcon(v?.vehicleType)}</span>
      <div className="min-w-0 flex-1">
        <div className={cn("truncate text-[17px] font-semibold", plate && "font-mono")}>{plate ?? model ?? tr("Walk-in")}</div>
        <div className="truncate text-[13px] text-muted-foreground">
          {[plate ? model : null, odo ? `${odo.toLocaleString()} km` : null].filter(Boolean).join(" · ") || tr("No details")}
        </div>
      </div>
      {v?.id && <ChevronRight className="size-4 text-muted-foreground" />}
    </>
  );
  return v?.id ? (
    <Link to="/vehicles/$vehicleId" params={{ vehicleId: v.id }} className="flex items-center gap-3 rounded-[20px] border bg-card p-4 transition-colors hover:bg-secondary/40">
      {body}
    </Link>
  ) : (
    <div className="flex items-center gap-3 rounded-[20px] border bg-card p-4">{body}</div>
  );
}

function CustomerCard({ sale }: { sale: Sale }) {
  const c = sale.customer;
  const tr = useTr();
  if (!c?.id) return null;
  const initials = c.name.split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  return (
    <Link to="/customers/$customerId" params={{ customerId: c.id }} className="flex items-center gap-3 rounded-[20px] border bg-card p-4 transition-colors hover:bg-secondary/40">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-foreground text-sm font-semibold text-background">{initials || "?"}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[17px] font-semibold">{c.name}</div>
        <div className="flex items-center gap-1 truncate text-[13px] text-muted-foreground">
          {shown(c.contact) ? (
            <>
              <Phone className="size-3" /> {c.contact}
            </>
          ) : (
            tr("No phone")
          )}
        </div>
      </div>
      <ChevronRight className="size-4 text-muted-foreground" />
    </Link>
  );
}

export function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="min-w-0 break-words text-right">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

