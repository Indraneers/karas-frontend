import { useEffect, useState } from "react";
import { ChevronRight, UserPlus, RotateCcw, Trash2, Wrench, X } from "lucide-react";
import { usePosStore, itemCount } from "@/features/pos/store/pos";
import { MaintenanceService } from "@/features/maintenance/types/maintenance-service";
import { calculateTotalCost, getTotal } from "@/features/sale/utils/sale";
import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";
import { getVehicleIcon } from "@/features/vehicle/utils/vehicle";
import { VehicleSheet } from "@/features/order-detail/components/vehicle-sheet";
import { OdometerField } from "@/features/order-detail/components/odometer-field";
import { POSActions as PosActions } from "@/features/order-detail/components/pos-actions";
import { PrefixedCurrencyInput } from "@/components/prefixed-currency-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SaleRequestDto, SaleResponseDto } from "@/features/sale/types/sale.dto";
import { SortableLine, SortableLines } from "./sortable-lines";
import { Keypad } from "@/features/restock/components/keypad";
import { ContactTray } from "./contact-tray";
import { ItemLine } from "./item-line";
import { cn } from "@/lib/utils";
import { T, useTr } from "@/lib/i18n";

const money = (c: number) => (c < 0 ? "−$" : "$") + convertRawCurrencyToDisplayCurrency(Math.abs(c));

interface CartPanelProps {
  saleId?: string;
  handlePayment: (dto: SaleRequestDto) => Promise<SaleResponseDto>;
  className?: string;
}

export function CartPanel({ saleId, handlePayment, className }: CartPanelProps) {
  const { items, maintenance, discount, resetPos, moveItem, moveService } = usePosStore();
  const [confirmClear, setConfirmClear] = useState(false);
  const [typing, setTyping] = useState(false);
  const services = maintenance.services;
  const total = getTotal({ items, maintenanceServices: services, discount });
  const count = items.reduce((n, i) => n + itemCount(i), 0) + services.length;
  const empty = items.length === 0 && services.length === 0;

  return (
    <aside className={cn("flex min-h-0 flex-col bg-card", className)}>
      <header className="flex h-[58px] items-center justify-between gap-3 px-6 pt-6">
        <h2 className="text-[26px] font-bold leading-none tracking-tight"><T>{saleId ? "Edit sale" : "New sale"}</T></h2>
        <div className="flex items-center gap-2">
          {saleId && <span className="font-mono text-xs text-muted-foreground">{saleId}</span>}
          {!saleId && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              aria-hidden={empty}
              tabIndex={empty ? -1 : 0}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] text-muted-foreground transition-opacity duration-200 hover:bg-secondary hover:text-foreground",
                empty && "pointer-events-none opacity-0"
              )}
            >
              <RotateCcw className="size-3.5" /> <T>Start over</T>
            </button>
          )}
        </div>
      </header>

      <div className="px-6 pt-5">
        <ContactBlock />
      </div>

      <div
        className="mt-4 min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-6"
        onFocus={(e) => {
          if (!e.target.matches("[data-amount]")) return;
          setTyping(true);
          // the keypad takes room from the list: keep the line being typed in view
          const line = e.target.closest("li");
          requestAnimationFrame(() => line?.scrollIntoView?.({ block: "nearest" }));
        }}
        onBlur={(e) => !(e.relatedTarget as Element | null)?.matches("[data-amount]") && setTyping(false)}
      >
        {empty ? (
          <div className="grid h-full min-h-[120px] place-items-center text-center text-sm text-muted-foreground">
            <T>Tap a product to add it.</T>
          </div>
        ) : (
          <SortableLines
            groups={[
              { ids: items.map((i) => i.id), onMove: moveItem },
              { ids: services.map((s) => s.service.id), onMove: moveService },
            ]}
          >
            {items.map((i) => (
              <ItemLine key={i.id} item={i} />
            ))}
            {services.map((s) => (
              <ServiceLine key={s.service.id} ms={s} />
            ))}
          </SortableLines>
        )}
      </div>

      <Keypad open={typing} />

      <footer className={cn("border-t px-6 pb-6 pt-4", typing && "pointer-coarse:hidden")}>
        <dl className="flex flex-col gap-1.5 text-[13px]">
          <div className="flex h-8 items-center justify-between">
            <dt className="text-muted-foreground tabular-nums"><T vars={{ n: count }}>{count === 1 ? "Subtotal · {n} item" : "Subtotal · {n} items"}</T></dt>
            <dd className="tabular-nums">{money(total + discount)}</dd>
          </div>
          <div className="flex h-8 items-center justify-between">
            <dt className="text-muted-foreground"><T>Discount</T></dt>
            <dd><DiscountInput /></dd>
          </div>
        </dl>
        <div className="mt-3 flex items-baseline justify-between border-t pt-3">
          <span className="text-base font-semibold"><T>Total</T></span>
          <span className="text-[36px] font-bold leading-none tracking-tight tabular-nums">{money(total)}</span>
        </div>
        <PosActions className="mt-5" saleId={saleId} handlePayment={handlePayment} />
      </footer>

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle><T>Start over?</T></DialogTitle>
            <DialogDescription><T>Clears the cart, customer and vehicle on this sale.</T></DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="secondary" onClick={() => setConfirmClear(false)}><T>Keep</T></Button>
            <Button
              variant="destructive"
              onClick={() => {
                resetPos();
                setConfirmClear(false);
              }}
            >
              <T>Clear sale</T>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
}

/* ── Customer & vehicle ──────────────────────────────────────────── */

function ContactBlock() {
  const { customer, vehicle, setDefaultVehicleAndCustomer } = usePosStore();
  const hasVehicle = !!vehicle?.id;
  const [tray, setTray] = useState(false);
  const [details, setDetails] = useState(false);

  useEffect(() => {
    const open = () => setTray(true);
    window.addEventListener("karas:pick-customer", open);
    return () => window.removeEventListener("karas:pick-customer", open);
  }, []);

  const plate = hasVehicle && vehicle.plateNumber && vehicle.plateNumber !== "-" ? vehicle.plateNumber : null;
  const model = hasVehicle && vehicle.makeAndModel && vehicle.makeAndModel !== "-" ? vehicle.makeAndModel : null;
  const phone = customer?.contact && customer.contact !== "-" ? customer.contact : null;

  return (
    <div className="flex flex-col gap-2">
      {!hasVehicle ? (
        <button
          type="button"
          onClick={() => setTray(true)}
          className="group flex h-16 items-center gap-3 rounded-2xl border border-dashed border-foreground/25 bg-secondary/40 px-3 text-left transition-all hover:border-solid hover:border-foreground/40 hover:bg-card hover:shadow-[0_6px_20px_-12px_rgba(0,0,0,0.25)] active:scale-[0.99]"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground text-background">
            <UserPlus className="size-[18px]" strokeWidth={1.8} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] font-semibold"><T>Add customer</T></span>
            <span className="truncate text-[13px] text-muted-foreground"><T>Find by plate, name or phone, or add new</T></span>
          </span>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-transform group-hover:translate-x-0.5">
            <ChevronRight className="size-4" />
          </span>
        </button>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card">
          <div className="flex items-center gap-1 pr-2">
            <button
              type="button"
              onClick={() => setDetails(true)}
              className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left hover:bg-secondary/50"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary [&_svg]:size-6">
                {getVehicleIcon(vehicle.vehicleType)}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="shrink-0 font-mono text-[15px] font-semibold">{plate ?? <T>No plate</T>}</span>
                  {model && <span className="truncate text-[13px] text-muted-foreground">{model}</span>}
                </span>
                <span className="truncate text-[13px] text-muted-foreground">
                  {[customer.name, phone].filter(Boolean).join(" · ")}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
            <IconBtn label="Remove" onClick={() => setDefaultVehicleAndCustomer()}>
              <X className="size-4" />
            </IconBtn>
          </div>
          <OdometerField bare className="border-t" />
        </div>
      )}

      <ContactTray open={tray} onOpenChange={setTray} />
      {hasVehicle && <VehicleSheet vehicle={vehicle} open={details} onOpenChange={setDetails} />}
    </div>
  );
}

function IconBtn({ label: en, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  const label = useTr()(en);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
    >
      {children}
    </button>
  );
}

/* ── Lines ───────────────────────────────────────────────────────── */

function ServiceLine({ ms }: { ms: MaintenanceService }) {
  const { updateService, toggleService } = usePosStore();
  const total = calculateTotalCost(ms.price, ms.discount, 1);
  return (
    <SortableLine id={ms.service.id} name={ms.service.name} className="flex items-center gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary">
        <Wrench className="size-4" strokeWidth={1.8} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="line-clamp-2 text-sm font-semibold leading-snug">{ms.service.name}</div>
        <Popover>
          <PopoverTrigger className="max-w-full truncate rounded text-left text-xs text-muted-foreground underline decoration-dotted underline-offset-2 hover:text-foreground">
            <T vars={{ price: money(ms.price) }}>{"Labour · {price}"}</T>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={8} className="w-80 rounded-[20px] p-4">
            <div className="text-[15px] font-semibold">{ms.service.name}</div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <MoneyField label="Price" value={ms.price} onChange={(v) => updateService(ms.service.id, { ...ms, price: v })} />
              <MoneyField label="Off" value={ms.discount} onChange={(v) => updateService(ms.service.id, { ...ms, discount: Math.min(v, ms.price) })} />
            </div>
          </PopoverContent>
        </Popover>
      </div>
      <IconBtn label="Remove" onClick={() => toggleService(ms.service)}>
        <Trash2 className="size-4" />
      </IconBtn>
      <span className="w-[72px] shrink-0 text-right text-[15px] font-bold tabular-nums">{money(total)}</span>
    </SortableLine>
  );
}

/** Labelled money input: big, right-aligned, $ prefix. */
function MoneyField({ label, value, onChange, className }: { label: string; value: number; onChange: (v: number) => void; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-xs text-muted-foreground"><T>{label}</T></span>
      <PrefixedCurrencyInput
        value={value}
        onValueChange={onChange}
        prefix="$"
        className="h-11 w-full rounded-xl border-input bg-card px-3 text-[15px] font-semibold tabular-nums focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-ring/40 [&>span]:hidden [&_input]:text-right"
      />
    </label>
  );
}

function DiscountInput() {
  const { discount, setDiscount } = usePosStore();
  const tr = useTr();
  return (
    <PrefixedCurrencyInput
      value={discount}
      onValueChange={(v) => setDiscount(v)}
      aria-label={tr("Discount on the whole sale")}
      prefix="$"
      className={cn(
        "h-9 w-28 rounded-[10px] border border-input bg-card px-2.5 text-[14px] tabular-nums text-muted-foreground transition-colors hover:border-foreground/30 focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-ring/40 [&>span]:hidden [&_input]:text-right",
        discount > 0 && "border-success/40 bg-success-soft/60 font-semibold text-success"
      )}
    />
  );
}
