import { useQuery } from "@tanstack/react-query";
import { usePosStore } from "@/features/pos/store/pos";
import { Item } from "@/features/sale/types/item";
import { getUnits } from "@/features/unit/api/unit";
import { Unit } from "@/features/unit/types/unit";
import { cn } from "@/lib/utils";
import { T, useTr } from "@/lib/i18n";

/** Sold by the litre ("Liter", "Litter", "លីត្រ"), not in a sealed bottle. */
export const isLoose = (unit: Unit) =>
  unit.toBaseUnit === 1000 && /^(l|lit+(er|re)s?|លីត្រ)$/i.test(unit.name.trim());

/**
 * Sizes this one can be poured from, smallest first. A drum saved as size 1 is
 * left out: taking 3 L from it would remove 3 whole drums.
 */
export const sourcesFor = (unit: Unit, sizes: Unit[]) =>
  sizes
    .filter((s) => s.product.id === unit.product.id && s.toBaseUnit > unit.toBaseUnit)
    .sort((a, b) => a.toBaseUnit - b.toBaseUnit);

/** "From: Liter · Pail · Drum" on a loose-litre line. Nothing is taken from a drum unless it is picked. */
export function StockSource({ item }: { item: Item }) {
  const tr = useTr();
  const updateItem = usePosStore((s) => s.updateItem);
  const { unit, stockUnit } = item;
  const sizes = useQuery({
    queryKey: ["units", "sizes-of", unit.product.id],
    queryFn: () => getUnits({ page: 0, size: 100, productId: unit.product.id }),
    staleTime: 60_000
  });
  const sources = sourcesFor(unit, (sizes.data?.content ?? []) as unknown as Unit[]);
  // keeps the saved choice visible while loading, or if that size was changed since
  if (stockUnit && !sources.some((s) => s.id === stockUnit.id)) sources.push(stockUnit);
  if (sources.length === 0) return null;

  return (
    <div role="group" aria-label={tr("Stock from")} className="mt-2.5 flex flex-wrap items-center gap-1.5">
      <span className="mr-0.5 text-xs text-muted-foreground"><T>From</T></span>
      {[unit, ...sources].map((s) => {
        const on = (stockUnit?.id ?? unit.id) === s.id;
        return (
          <button
            key={s.id}
            type="button"
            aria-pressed={on}
            onClick={() => updateItem(item.id, { ...item, stockUnit: s.id === unit.id ? null : s })}
            className={cn(
              "h-9 rounded-full border px-3 text-[13px] font-medium whitespace-nowrap transition-colors active:scale-[0.97]",
              on ? "border-foreground bg-foreground text-background" : "border-input bg-card hover:bg-secondary"
            )}
          >
            {s.name.trim()}
            {s.id !== unit.id && ` ${ Math.round(s.toBaseUnit / 10) / 100 } ${ s.product.baseUnit || "L" }`}
          </button>
        );
      })}
    </div>
  );
}
