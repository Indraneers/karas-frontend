import { useEffect, useState } from "react";
import { Box, ChevronRight, UserPlus, Minus, Plus, RotateCcw, Trash2, Wrench, X } from "lucide-react";
import { usePosStore, itemCount } from "@/features/pos/store/pos";
import { Item } from "@/features/sale/types/item";
import { MaintenanceService } from "@/features/maintenance/types/maintenance-service";
import { calculateTotalCost, calculateUnitItemTotalCost, getTotal } from "@/features/sale/utils/sale";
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
import { ContactTray } from "./contact-tray";
import { cn } from "@/lib/utils";
import { T, useTr } from "@/lib/i18n";

const money = (c: number) => (c < 0 ? "−$" : "$") + convertRawCurrencyToDisplayCurrency(Math.abs(c));

interface CartPanelProps {
  saleId?: string;
  handlePayment: (dto: SaleRequestDto) => Promise<SaleResponseDto>;
  className?: string;
}

export function CartPanel({ saleId, handlePayment, className }: CartPanelProps) {
  const { items, maintenance, discount, resetPos } = usePosStore();
  const [confirmClear, setConfirmClear] = useState(false);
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

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-6">
        {empty ? (
          <div className="grid h-full min-h-[120px] place-items-center text-center text-sm text-muted-foreground">
            <T>Tap a product to add it.</T>
          </div>
        ) : (
          <ul className="flex flex-col">
            {items.map((i) => (
              <ItemLine key={i.id} item={i} />
            ))}
            {services.map((s) => (
              <ServiceLine key={s.service.id} ms={s} />
            ))}
          </ul>
        )}
      </div>

      <footer className="border-t px-6 pb-6 pt-4">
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

function ItemLine({ item }: { item: Item }) {
  const { setItemCount, updateItem } = usePosStore();
  const unit = item.unit;
  const n = itemCount(item);
  const total = calculateUnitItemTotalCost(item.price, item.discount, item);
  const variable = unit.product.variable;
  const size = variable ? `${Math.round((unit.toBaseUnit / 1000) * 100) / 100} ${unit.product.baseUnit || "L"}` : unit.name;
  // Cashiers quote the bottle/can, not the litre: edit "each", store per base unit.
  const factor = variable ? unit.toBaseUnit / 1000 : 1;
  const toEach = (perBase: number) => Math.round(perBase * factor);
  // exact: 2550¢ for a 4 L can is stored as 637.5¢/L, the line rounds once
  const fromEach = (each: number) => Math.round((each / factor) * 10000) / 10000;
  const changed = item.price !== unit.price;
  const off = toEach(item.discount);

  return (
    <li className="border-b py-3 last:border-b-0 animate-in fade-in slide-in-from-right-2 duration-200">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary">
          {unit.img ? (
            <img src={unit.img} alt="" className="h-full w-full object-contain p-1 mix-blend-multiply dark:mix-blend-normal" />
          ) : (
            <Box className="size-4 text-muted-foreground/60" strokeWidth={1.5} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-sm font-semibold leading-snug" title={unit.product.name}>{unit.product.name}</div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            {size}
            {changed && <> · <T vars={{ price: money(toEach(unit.price)) }}>{"list {price}"}</T></>}
          </div>
        </div>
        <span className="shrink-0 pt-0.5 text-right text-[15px] font-bold tabular-nums">{money(total)}</span>
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <LineMoney
          label="Each"
          value={toEach(item.price)}
          tone={changed ? "changed" : undefined}
          onChange={(v) => updateItem(item.id, { ...item, price: fromEach(v), discount: v > 0 ? Math.min(item.discount, fromEach(v)) : item.discount })}
        />
        <LineMoney
          label="Off"
          value={off}
          tone={off > 0 ? "off" : undefined}
          onChange={(v) => updateItem(item.id, { ...item, discount: Math.min(fromEach(v), item.price) })}
        />
        {(changed || off > 0) && (
          <IconBtn label="Back to list price" onClick={() => updateItem(item.id, { ...item, price: unit.price, discount: 0 })}>
            <RotateCcw className="size-4" />
          </IconBtn>
        )}
        <Stepper compact value={n} decimals={variable} onChange={(v) => setItemCount(item.id, v)} />
      </div>
    </li>
  );
}

/** Small money box typed straight into on the cart line. */
function LineMoney({ label, value, tone, onChange }: { label: string; value: number; tone?: "changed" | "off"; onChange: (v: number) => void }) {
  const tr = useTr();
  // Typing uses the raw input; at rest it reads like money everywhere else ("$2,148.50").
  const [editing, setEditing] = useState(false);
  return (
    <label
      className={cn(
        "flex h-9 min-w-0 flex-1 cursor-text items-center gap-1 rounded-[10px] border border-input bg-card pl-2.5 pr-1 transition-colors hover:border-foreground/30 focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-ring/40",
        tone === "changed" && "border-warning/50 bg-warning-soft/50",
        tone === "off" && "border-success/40 bg-success-soft/60"
      )}
    >
      <span className="shrink-0 text-xs text-muted-foreground">{tr(label)}</span>
      {editing ? (
        <PrefixedCurrencyInput
          value={value}
          onValueChange={onChange}
          prefix="$"
          autoFocus
          aria-label={tr(label === "Off" ? "Off each" : "Price each")}
          onFocus={(e: React.FocusEvent<HTMLInputElement>) => e.currentTarget.select()}
          onBlur={() => setEditing(false)}
          className="h-full w-0 min-w-0 flex-1 border-0 bg-transparent p-0 text-[14px] font-semibold tabular-nums [&>span]:hidden [&_input]:w-0 [&_input]:min-w-0 [&_input]:flex-1 [&_input]:text-right"
        />
      ) : (
        <button
          type="button"
          onFocus={() => setEditing(true)}
          onClick={() => setEditing(true)}
          aria-label={tr(label === "Off" ? "Off each" : "Price each")}
          className={cn(
            "min-w-0 flex-1 truncate text-right text-[14px] font-semibold tabular-nums outline-none",
            tone === "off" && "text-success",
            !value && label === "Off" && "font-normal text-muted-foreground"
          )}
        >
          {money(value)}
        </button>
      )}
    </label>
  );
}

function ServiceLine({ ms }: { ms: MaintenanceService }) {
  const { updateService, toggleService } = usePosStore();
  const total = calculateTotalCost(ms.price, ms.discount, 1);
  return (
    <li className="flex items-center gap-3 border-b py-3 last:border-b-0 animate-in fade-in slide-in-from-right-2 duration-200">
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
    </li>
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

function Stepper({ value, decimals, compact, onChange }: { value: number; decimals?: boolean; compact?: boolean; onChange: (v: number) => void }) {
  const tr = useTr();
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  return (
    <div className={cn("flex shrink-0 items-center rounded-full bg-secondary px-0.5", compact ? "h-9" : "h-11 px-1")}>
      <button
        type="button"
        aria-label={tr("Less")}
        onClick={() => onChange(Math.max(0, Math.round((value - 1) * 1000) / 1000))}
        className={cn("grid place-items-center rounded-full hover:bg-card active:scale-90 transition", compact ? "size-8" : "size-9")}
      >
        {value <= 1 ? <Trash2 className="size-4 text-muted-foreground" /> : <Minus className="size-4" />}
      </button>
      <input
        inputMode={decimals ? "decimal" : "numeric"}
        aria-label={tr("Quantity")}
        value={text}
        onChange={(e) => {
          const t = e.target.value.replace(decimals ? /[^\d.]/g : /[^\d]/g, "");
          setText(t);
          const n = Number(t);
          if (t && !t.endsWith(".") && n > 0) onChange(n);
        }}
        onBlur={() => setText(String(value))}
        className={cn("bg-transparent text-center text-[15px] font-semibold tabular-nums outline-none", compact ? "w-7" : "w-9")}
      />
      <button
        type="button"
        aria-label={tr("More")}
        onClick={() => onChange(Math.round((value + 1) * 1000) / 1000)}
        className={cn("grid place-items-center rounded-full hover:bg-card active:scale-90 transition", compact ? "size-8" : "size-9")}
      >
        <Plus className="size-4" />
      </button>
    </div>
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
