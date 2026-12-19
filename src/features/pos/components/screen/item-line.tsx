import { useEffect, useRef, useState } from "react";
import { Box, Minus, Plus, RotateCcw, Trash2 } from "lucide-react";
import { usePosStore } from "@/features/pos/store/pos";
import {
  countOf, listPriceOf, offOf, oneLabel, perLabel, priceOf, sellByOf, withCount, withOff, withPrice, withSellBy
} from "@/features/pos/utils/sell-by";
import { Item, SellBy } from "@/features/sale/types/item";
import { calculateUnitItemTotalCost } from "@/features/sale/utils/sale";
import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";
import { AmountInput, isTouch } from "@/features/restock/components/amount-box";
import { hasBaseBox } from "@/features/restock/utils/amount";
import { cn } from "@/lib/utils";
import { T, useTr } from "@/lib/i18n";
import { SortableLine } from "./sortable-lines";
import { isLoose, StockSource } from "./stock-source";

const money = (c: number) => (c < 0 ? "−$" : "$") + convertRawCurrencyToDisplayCurrency(Math.abs(c));

/**
 * One product on the sale. Closed it is a single row; the one being worked on
 * opens: size or litre, how many, what price. Tapping a product opens its line.
 */
export function ItemLine({ item }: { item: Item }) {
  const open = usePosStore((s) => s.openItem === item.id);
  const setOpenItem = usePosStore((s) => s.setOpenItem);
  const unit = item.unit;
  const off = offOf(item);
  // a saved sale can hold a picture link that has since expired
  const [broken, setBroken] = useState(false);

  return (
    <SortableLine id={item.id} name={unit.product.name}>
      <button
        type="button"
        data-drag
        aria-expanded={open}
        onClick={() => setOpenItem(open ? null : item.id)}
        className="-mx-6 -my-3 flex w-[calc(100%+3rem)] cursor-pointer items-start gap-3 px-6 py-3 text-left outline-none transition-colors hover:bg-secondary/60 focus-visible:bg-secondary/60"
      >
        <span className="grid grid-rows-1 size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary">
          {unit.img && !broken ? (
            <img src={unit.img} alt="" draggable={false} onError={() => setBroken(true)} className="h-full w-full object-contain p-1 mix-blend-multiply dark:mix-blend-normal" />
          ) : (
            <Box className="size-4 text-muted-foreground/60" strokeWidth={1.5} />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm font-semibold leading-snug" title={unit.product.name}>{unit.product.name}</span>
          <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground">
            {countOf(item)} × {money(priceOf(item))}
            {off > 0 && <span className="text-success"> −{money(off)}</span>}
            {" · "}{oneLabel(item)}
            {item.stockUnit && <> · <T vars={{ name: item.stockUnit.name.trim() }}>{"from {name}"}</T></>}
          </span>
        </span>
        <span className="shrink-0 pt-0.5 text-right text-[15px] font-bold tabular-nums">
          {money(calculateUnitItemTotalCost(item.price, item.discount, item))}
        </span>
      </button>
      {open && <Editor item={item} />}
    </SortableLine>
  );
}

function Editor({ item }: { item: Item }) {
  const tr = useTr();
  const { updateItem, removeItem, setOpenItem } = usePosStore();
  const root = useRef<HTMLDivElement>(null);
  const set = (next: Item) => updateItem(item.id, next);
  const focus = (box: "qty" | "price") =>
    root.current?.querySelector<HTMLInputElement>(`[data-amount="${ box }"]`)?.focus();

  // A keyboard goes straight to the quantity. On a touch screen the keypad waits to be asked for.
  useEffect(() => {
    root.current?.closest("li")?.scrollIntoView?.({ block: "nearest" });
    if (!isTouch()) focus("qty");
  }, []);

  function done() {
    setOpenItem(null);
    if (!isTouch()) {
      const search = document.querySelector<HTMLInputElement>("[data-pos-search]");
      search?.focus();
      search?.select();
    }
  }

  const count = countOf(item);
  const off = offOf(item);
  const changed = item.price !== item.unit.price;
  const step = (by: number) => set(withCount(item, count + by));

  return (
    <div ref={root} className="mt-3 flex flex-col gap-2 animate-in fade-in slide-in-from-top-1 duration-150">
      {hasBaseBox(item.unit) && (
        <SellBySwitch
          item={item}
          onPick={(by) => {
            set(withSellBy(item, by));
            if (!isTouch()) focus("qty");
          }}
        />
      )}
      {isLoose(item.unit) && <StockSource item={item} />}

      <div className="grid grid-cols-2 gap-2">
        <div className={cn(BOX, "px-1")}>
          <StepButton label={tr("Less")} onClick={() => (count <= 1 ? removeItem(item.id) : step(-1))}>
            {count <= 1 ? <Trash2 className="size-4 text-muted-foreground" /> : <Minus className="size-4" />}
          </StepButton>
          <NumberInput
            id="qty"
            label={tr("Quantity")}
            value={count}
            onChange={(n) => set(withCount(item, n))}
            onEnter={() => focus("price")}
            className="text-center text-lg"
          />
          <StepButton label={tr("More")} onClick={() => step(1)}><Plus className="size-4" /></StepButton>
        </div>
        <MoneyBox
          id="price"
          label={tr("Price each")}
          before="$"
          after={`/ ${ perLabel(item) }`}
          value={priceOf(item)}
          className={changed ? "border-warning/50 bg-warning-soft/50" : undefined}
          onChange={(c) => set(withPrice(item, c))}
          onEnter={done}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <MoneyBox
          id="off"
          label={tr("Off each")}
          before={`${ tr("Off") } $`}
          value={off}
          className={off > 0 ? "border-success/40 bg-success-soft/60 text-success" : undefined}
          onChange={(c) => set(withOff(item, c))}
          onEnter={done}
        />
        {(changed || off > 0) && (
          <button
            type="button"
            aria-label={tr("Back to list price")}
            onClick={() => set({ ...item, price: item.unit.price, discount: 0 })}
            className="inline-flex h-12 min-w-0 items-center justify-center gap-1.5 rounded-xl text-[13px] tabular-nums text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <RotateCcw className="size-4 shrink-0" />
            <span className="truncate"><T vars={{ price: money(listPriceOf(item)) }}>{"list {price}"}</T></span>
          </button>
        )}
      </div>
    </div>
  );
}

const BOX =
  "flex h-12 min-w-0 items-center rounded-xl border border-input bg-card transition-colors focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-ring/40";

/** The bottle or a litre of it, each with its price. */
function SellBySwitch({ item, onPick }: { item: Item; onPick: (by: SellBy) => void }) {
  const tr = useTr();
  return (
    <div role="group" aria-label={tr("Sell by")} className="grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1">
      {(["pack", "base"] as const).map((by) => {
        const one = { ...item, by };
        const on = sellByOf(item) === by;
        return (
          <button
            key={by}
            type="button"
            aria-pressed={on}
            onClick={() => !on && onPick(by)}
            className={cn(
              "flex h-12 min-w-0 flex-col items-center justify-center rounded-xl px-2 leading-tight transition-colors active:scale-[0.98]",
              on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span className="max-w-full truncate text-[13px] font-semibold">{oneLabel(one)}</span>
            <span className="text-xs tabular-nums opacity-70">{money(priceOf(one))}</span>
          </button>
        );
      })}
    </div>
  );
}

function StepButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-10 shrink-0 place-items-center rounded-lg hover:bg-secondary active:scale-90 transition"
    >
      {children}
    </button>
  );
}

interface NumberInputProps {
  id: string;
  label: string;
  value: number;
  /** Money may go to 0; a quantity keeps its last number until a new one is typed. */
  allowZero?: boolean;
  format?: (n: number) => string;
  className?: string;
  onChange: (n: number) => void;
  onEnter: () => void;
}

/** Lets a box be emptied, or read "0.", on the way to the next number. */
function NumberInput({ id, label, value, allowZero, onChange, ...rest }: NumberInputProps) {
  const [pending, setPending] = useState<number | null>();
  return (
    <AmountInput
      id={id}
      ariaLabel={label}
      decimals
      value={pending === undefined ? value : pending}
      onChange={(n) => {
        setPending(n ? undefined : n);
        if (n || allowZero) onChange(n ?? 0);
      }}
      onBlur={() => setPending(undefined)}
      onEscape={() => (document.activeElement as HTMLElement | null)?.blur()}
      {...rest}
    />
  );
}

/** Takes and gives cents, shows dollars. */
function MoneyBox({ before, after, value, className, onChange, ...rest }: Omit<NumberInputProps, "format" | "allowZero"> & { before: string; after?: string }) {
  return (
    <label className={cn(BOX, "cursor-text gap-1 px-3", className)}>
      <span className="shrink-0 text-[13px] text-muted-foreground">{before}</span>
      <NumberInput
        {...rest}
        allowZero
        value={value / 100}
        format={(n) => n.toFixed(2)}
        onChange={(n) => onChange(Math.round(n * 100))}
        className="text-lg"
      />
      {after && <span className="max-w-[45%] shrink-0 truncate text-[13px] text-muted-foreground">{after}</span>}
    </label>
  );
}
