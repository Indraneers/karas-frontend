import { useQuery } from "@tanstack/react-query";
import { Box } from "lucide-react";
import { T, useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/features/currency/utils/currency";
import { getCategories } from "@/features/category/api/category";
import { getUnits } from "../api/unit";
import { convertUnitDtoToUnit } from "../util/convert";
import { Unit } from "../types/unit";
import { packPrice, packsOf, stockLevel, summarize } from "../utils/stock";
import { ProductTypeBadge } from "@/features/product/components/product-type-badge";

/** Every unit (shops have hundreds, not thousands): for the summary and the low/out filters. */
export function useAllUnits() {
  return useQuery({
    queryKey: ["units", "all"],
    queryFn: async () => {
      const all: Unit[] = [];
      for (let page = 0; page < 50; page++) {
        const res = await getUnits({ page, size: 100 });
        all.push(...res.content.map(convertUnitDtoToUnit));
        if (page + 1 >= res.totalPages) break;
      }
      return all;
    },
  });
}

export type StockFilter = "low" | "out" | undefined;

/** Flat strip like Home: items, low, out, stock value. Low and out filter the list. */
export function StockSummary({ units, filter, onFilter }: { units?: Unit[]; filter: StockFilter; onFilter: (f: StockFilter) => void }) {
  const s = units ? summarize(units) : null;
  const cell = "flex flex-col gap-1 px-4 py-5 text-left lg:px-6";
  return (
    <div className="-mx-4 -mt-5 grid grid-cols-2 border-b lg:-mx-6 lg:grid-cols-4 [&>*]:border-border [&>*:nth-child(odd)]:border-r lg:[&>*]:border-r lg:[&>*:last-child]:border-r-0 [&>*:nth-child(-n+2)]:border-b lg:[&>*]:border-b-0">
      <div className={cell}>
        <span className="text-[13px] font-medium text-muted-foreground"><T>Items</T></span>
        {s ? <span className="text-[34px] font-semibold leading-tight tracking-tight tabular-nums">{s.count}</span> : <Skeleton className="h-9 w-16" />}
        <span className="text-[13px] text-muted-foreground"><T>Sizes and packs</T></span>
      </div>
      <FilterTile label="Running low" sub="3 or fewer left" value={s?.low} on={filter === "low"} tone="low" onClick={() => onFilter(filter === "low" ? undefined : "low")} />
      <FilterTile label="Out of stock" sub="None on the shelf" value={s?.out} on={filter === "out"} tone="out" onClick={() => onFilter(filter === "out" ? undefined : "out")} />
      <div className={cell}>
        <span className="text-[13px] font-medium text-muted-foreground"><T>Stock value</T></span>
        {s ? <span className="text-[34px] font-semibold leading-tight tracking-tight tabular-nums">{formatMoney(s.value)}</span> : <Skeleton className="h-9 w-28" />}
        <span className="text-[13px] text-muted-foreground"><T>At selling price</T></span>
      </div>
    </div>
  );
}

function FilterTile({ label, sub, value, on, tone, onClick }: { label: string; sub: string; value?: number; on: boolean; tone: "low" | "out"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "group flex flex-col gap-1 px-4 py-5 text-left transition-colors hover:bg-secondary/50 lg:px-6",
        on && (tone === "low" ? "bg-warning-soft/60 hover:bg-warning-soft/80" : "bg-danger-soft/60 hover:bg-danger-soft/80")
      )}
    >
      <span className="flex items-center justify-between text-[13px] font-medium text-muted-foreground">
        <T>{label}</T>
        <span className={cn("text-xs opacity-0 transition-opacity group-hover:opacity-100", on && "opacity-100")}>
          {on ? <T>Show all</T> : <T>Show</T>}
        </span>
      </span>
      {value === undefined ? (
        <Skeleton className="h-9 w-12" />
      ) : (
        <span className={cn("text-[34px] font-semibold leading-tight tracking-tight tabular-nums", value > 0 && (tone === "low" ? "text-warning" : "text-destructive"))}>{value}</span>
      )}
      <span className="text-[13px] text-muted-foreground"><T>{sub}</T></span>
    </button>
  );
}

/** Category chips, same as New sale. */
export function CategoryChips({ value, onChange }: { value?: string; onChange: (id: string | undefined) => void }) {
  const { data } = useQuery({ queryKey: ["categories"], queryFn: () => getCategories() });
  const chip = (active: boolean) =>
    cn(
      "inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
      active ? "border-foreground bg-foreground text-background" : "border-input bg-card hover:bg-secondary"
    );
  return (
    <div className="-mx-1 flex shrink-0 gap-2 overflow-x-auto px-1 py-0.5 [scrollbar-width:none]">
      <button type="button" className={chip(!value)} onClick={() => onChange(undefined)}>
        <T>All</T>
      </button>
      {data?.map((c) => (
        <button key={c.id} type="button" className={chip(value === c.id)} onClick={() => onChange(value === c.id ? undefined : c.id)}>
          {c.name}
        </button>
      ))}
    </div>
  );
}

/* ── Row cells ──────────────────────────────────────────────────── */

export function ItemCell({ unit }: { unit: Unit }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid grid-rows-1 size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary">
        {unit.img ? (
          <img src={unit.img} alt="" className="h-full w-full object-contain p-1 mix-blend-multiply dark:mix-blend-normal" />
        ) : (
          <Box className="size-4 text-muted-foreground/60" strokeWidth={1.5} />
        )}
      </span>
      <div className="min-w-0">
        <div className="truncate font-medium">{unit.product.name}</div>
        <div className="flex items-center gap-1.5 truncate text-[13px] text-muted-foreground">
          <span>{unit.name}</span>
          {unit.product.identifier && (
            <span className="inline-flex h-5 items-center rounded-[5px] bg-secondary px-1.5 text-[11px] font-medium text-foreground">{unit.product.identifier}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function PackPriceCell({ unit }: { unit: Unit }) {
  return (
    <div className="text-right tabular-nums">
      <div className="font-semibold">{formatMoney(packPrice(unit))}</div>
      {unit.product.variable && (
        <div className="text-[12px] text-muted-foreground">
          {formatMoney(Math.round(unit.price))} / {unit.product.baseUnit || "L"}
        </div>
      )}
    </div>
  );
}

export function StockCell({ unit }: { unit: Unit }) {
  const tr = useTr();
  const n = packsOf(unit);
  const level = stockLevel(unit);
  return (
    <div className="flex items-center justify-end gap-2.5">
      <span className={cn("text-[15px] font-semibold tabular-nums", level === "out" && "text-destructive")}>{n}</span>
      <span
        className={cn(
          "inline-flex h-6 w-[68px] items-center justify-center rounded-[5px] text-xs font-medium",
          level === "ok" && "bg-success-soft text-success",
          level === "low" && "bg-warning-soft text-warning",
          level === "out" && "bg-danger-soft text-destructive"
        )}
      >
        {level === "ok" ? tr("In stock") : level === "low" ? tr("Low") : tr("Out")}
      </span>
    </div>
  );
}

export function TypeCell({ unit }: { unit: Unit }) {
  return <ProductTypeBadge variable={unit.product.variable} />;
}
