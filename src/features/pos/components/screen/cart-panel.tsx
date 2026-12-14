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
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SaleRequestDto, SaleResponseDto } from "@/features/sale/types/sale.dto";
import { ContactTray } from "./contact-tray";
import { cn } from "@/lib/utils";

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
      <header className="flex items-start justify-between gap-3 px-6 pt-6">
        <h2 className="text-[26px] font-bold leading-none tracking-tight">{saleId ? "Edit sale" : "New sale"}</h2>
        <div className="flex items-center gap-2">
          {saleId && <span className="font-mono text-xs text-muted-foreground">{saleId}</span>}
          {!saleId && !empty && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <RotateCcw className="size-3.5" /> Start over
            </button>
          )}
        </div>
      </header>

      <div className="px-6 pt-5">
        <ContactBlock />
      </div>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto px-6">
        {empty ? (
          <div className="grid h-full min-h-[120px] place-items-center text-center text-sm text-muted-foreground">
            Tap a product to add it.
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
            <dt className="text-muted-foreground tabular-nums">Subtotal · {count} {count === 1 ? "item" : "items"}</dt>
            <dd className="tabular-nums">{money(total + discount)}</dd>
          </div>
          <div className="flex h-8 items-center justify-between">
            <dt className="text-muted-foreground">Discount</dt>
            <dd><DiscountInput /></dd>
          </div>
        </dl>
        <div className="mt-3 flex items-baseline justify-between border-t pt-3">
          <span className="text-base font-semibold">Total</span>
          <span className="text-[36px] font-bold leading-none tracking-tight tabular-nums">{money(total)}</span>
        </div>
        <PosActions className="mt-5" saleId={saleId} handlePayment={handlePayment} />
      </footer>

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Start over?</DialogTitle>
            <DialogDescription>Clears the cart, customer and vehicle on this sale.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="secondary" onClick={() => setConfirmClear(false)}>Keep</Button>
            <Button
              variant="destructive"
              onClick={() => {
                resetPos();
                setConfirmClear(false);
              }}
            >
              Clear sale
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
          className="group flex h-16 items-center gap-3 rounded-2xl border bg-card px-3 text-left transition-all hover:border-foreground/25 active:scale-[0.99]"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground text-background">
            <UserPlus className="size-[18px]" strokeWidth={1.8} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] font-semibold">Add customer</span>
            <span className="truncate text-[13px] text-muted-foreground">Find by plate, name or phone, or add new</span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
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
                  <span className="shrink-0 font-mono text-[15px] font-semibold">{plate ?? "No plate"}</span>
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

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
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
  const { setItemCount } = usePosStore();
  const unit = item.unit;
  const n = itemCount(item);
  const total = calculateUnitItemTotalCost(item.price, item.discount, item);
  const variable = unit.product.variable;
  const size = variable ? `${Math.round((unit.toBaseUnit / 1000) * 100) / 100} ${unit.product.baseUnit || "L"}` : unit.name;

  return (
    <li className="flex items-center gap-3 border-b py-3 last:border-b-0 animate-in fade-in slide-in-from-right-2 duration-200">
      <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary">
        {unit.img ? (
          <img src={unit.img} alt="" className="h-full w-full object-contain p-1 mix-blend-multiply dark:mix-blend-normal" />
        ) : (
          <Box className="size-4 text-muted-foreground/60" strokeWidth={1.5} />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="line-clamp-2 text-sm font-semibold leading-snug" title={unit.product.name}>{unit.product.name}</div>
        <PriceEditor item={item} size={size} />
      </div>
      <Stepper value={n} decimals={variable} onChange={(v) => setItemCount(item.id, v)} />
      <span className="w-[72px] shrink-0 text-right text-[15px] font-bold tabular-nums">{money(total)}</span>
    </li>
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
            Labour · {money(ms.price)}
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

/** Price each and off each sit on the line as tags; tapping one opens the editor on that field. */
function PriceEditor({ item, size }: { item: Item; size: string }) {
  const { updateItem, setItemCount } = usePosStore();
  const [open, setOpen] = useState(false);
  const [field, setField] = useState<"price" | "off">("price");
  const unit = item.unit;
  // Cashiers quote the bottle/can, not the litre: edit "each", store per base unit.
  const factor = unit.product.variable ? unit.toBaseUnit / 1000 : 1;
  const toEach = (perBase: number) => Math.round(perBase * factor);
  // exact: 2550¢ for a 4 L can is stored as 637.5¢/L, the line rounds once
  const fromEach = (each: number) => Math.round((each / factor) * 10000) / 10000;
  const listEach = toEach(unit.price);
  const each = toEach(item.price);
  const off = toEach(item.discount);
  const changed = item.price !== unit.price;
  const lineTotal = calculateUnitItemTotalCost(item.price, item.discount, item);
  const openOn = (f: "price" | "off") => {
    setField(f);
    setOpen(true);
  };
  const tag = "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-[5px] px-1.5 text-xs font-medium tabular-nums transition-colors";
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <span className="mr-0.5 text-xs text-muted-foreground">{size}</span>
          <button
            type="button"
            onClick={() => openOn("price")}
            aria-label="Change price each"
            className={cn(tag, "bg-secondary text-foreground hover:bg-foreground/10", changed && "bg-warning-soft")}
          >
            {changed && <span className="text-muted-foreground line-through">{money(listEach)}</span>}
            {money(each)} each
          </button>
          <button
            type="button"
            onClick={() => openOn("off")}
            aria-label="Take money off each"
            className={cn(
              tag,
              off > 0
                ? "bg-success-soft text-success hover:bg-success-soft/70"
                : "border border-dashed border-foreground/20 text-muted-foreground hover:border-foreground/40 hover:text-foreground"
            )}
          >
            {off > 0 ? <>−{money(off)} off</> : <><Plus className="size-3" /> Off</>}
          </button>
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-80 rounded-[20px] p-0"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          const input = (e.currentTarget as HTMLElement | null)?.querySelector<HTMLInputElement>(`[data-field="${field}"] input`);
          input?.focus();
          input?.select();
        }}
      >
        <div className="flex items-start justify-between gap-3 px-4 pt-4">
          <div className="min-w-0">
            <div className="text-[15px] font-semibold leading-snug">{unit.product.name}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              List {money(listEach)} each{changed && <> · now {money(each)}</>}
            </div>
          </div>
          <span className="shrink-0 text-[15px] font-bold tabular-nums">{money(lineTotal)}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 px-4 pt-4">
          <div data-field="price">
            <MoneyField label="Price each" value={each} onChange={(v) => updateItem(item.id, { ...item, price: fromEach(v) })} />
          </div>
          <div data-field="off">
            <MoneyField label="Off each" value={off} onChange={(v) => updateItem(item.id, { ...item, discount: Math.min(fromEach(v), item.price) })} />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t px-2 py-2">
          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setItemCount(item.id, 0)}>
            <Trash2 /> Remove
          </Button>
          {(changed || off > 0) && (
            <Button variant="secondary" size="sm" onClick={() => updateItem(item.id, { ...item, price: unit.price, discount: 0 })}>
              <RotateCcw /> List price
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Labelled money input: big, right-aligned, $ prefix. */
function MoneyField({ label, value, onChange, className }: { label: string; value: number; onChange: (v: number) => void; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-xs text-muted-foreground">{label}</span>
      <PrefixedCurrencyInput
        value={value}
        onValueChange={onChange}
        prefix="$"
        className="h-11 w-full rounded-xl border-input bg-card px-3 text-[15px] font-semibold tabular-nums focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-ring/40 [&>span]:hidden [&_input]:text-right"
      />
    </label>
  );
}

function Stepper({ value, decimals, onChange }: { value: number; decimals?: boolean; onChange: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  return (
    <div className="flex h-11 shrink-0 items-center rounded-full bg-secondary px-1">
      <button
        type="button"
        aria-label="Less"
        onClick={() => onChange(Math.max(0, Math.round((value - 1) * 1000) / 1000))}
        className="grid size-9 place-items-center rounded-full hover:bg-card active:scale-90 transition"
      >
        {value <= 1 ? <Trash2 className="size-4 text-muted-foreground" /> : <Minus className="size-4" />}
      </button>
      <input
        inputMode={decimals ? "decimal" : "numeric"}
        aria-label="Quantity"
        value={text}
        onChange={(e) => {
          const t = e.target.value.replace(decimals ? /[^\d.]/g : /[^\d]/g, "");
          setText(t);
          const n = Number(t);
          if (t && !t.endsWith(".") && n > 0) onChange(n);
        }}
        onBlur={() => setText(String(value))}
        className="w-9 bg-transparent text-center text-[15px] font-semibold tabular-nums outline-none"
      />
      <button
        type="button"
        aria-label="More"
        onClick={() => onChange(Math.round((value + 1) * 1000) / 1000)}
        className="grid size-9 place-items-center rounded-full hover:bg-card active:scale-90 transition"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}

function DiscountInput() {
  const { discount, setDiscount } = usePosStore();
  return (
    <PrefixedCurrencyInput
      value={discount}
      onValueChange={(v) => setDiscount(v)}
      aria-label="Discount on the whole sale"
      prefix="$"
      className={cn(
        "h-8 w-24 rounded-full border-transparent bg-secondary px-3 text-[13px] tabular-nums focus-within:border-foreground/30 focus-within:bg-card focus-within:ring-2 focus-within:ring-ring/40 [&>span]:hidden [&_input]:text-right",
        discount > 0 && "font-semibold text-foreground"
      )}
    />
  );
}
