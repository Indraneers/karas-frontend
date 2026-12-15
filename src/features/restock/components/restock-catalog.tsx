import { useEffect, useMemo, useRef, useState } from "react";
import { UseQueryResult } from "@tanstack/react-query";
import { Box, Search, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Unit } from "@/features/unit/types/unit";
import { formatMoney } from "@/features/currency/utils/currency";
import { packPrice, stockLevel } from "@/features/unit/utils/stock";
import { cn } from "@/lib/utils";
import { T, useTr } from "@/lib/i18n";
import { useRestockDraft } from "../store/restock-draft";
import { packSize, sizeLabel, tidy, toPacks } from "../utils/amount";
import { focusSearch, showNumber } from "../utils/ui";
import { groupByProduct, ProductRow, searchUnits, sharesName } from "../utils/catalog";

interface RestockCatalogProps {
  query: UseQueryResult<Unit[]>;
  onPick: (unit: Unit, by: "tap" | "key") => void;
  className?: string;
}

const FIRST = 40;

/** Left side: search, categories, and one row per product with its sizes as buttons. */
export function RestockCatalog({ query, onPick, className }: RestockCatalogProps) {
  const tr = useTr();
  const [text, setText] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);
  const [limit, setLimit] = useState(FIRST);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const q = text.trim();

  const units = query.data;
  const categories = useMemo(() => [...new Set((units ?? []).map((u) => u.category).filter(Boolean))].sort(), [units]);
  const rows = useMemo(() => {
    const all = units ?? [];
    // Searching looks everywhere; a category only narrows browsing.
    return groupByProduct(q ? searchUnits(all, q) : category ? all.filter((u) => u.category === category) : all);
  }, [units, q, category]);
  const shown = rows.slice(0, limit);
  const flat = shown.flatMap((r) => r.units);
  const active = q ? flat[Math.min(cursor, flat.length - 1)] : undefined;

  function browse(nextText: string, nextCategory = category) {
    setText(nextText);
    setCategory(nextCategory);
    setCursor(0);
    setLimit(FIRST);
    listRef.current?.scrollTo({ top: 0 });
  }

  useEffect(() => {
    if (active) listRef.current?.querySelector(`[data-size="${ active.id }"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("input,textarea,[contenteditable]");
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        focusSearch();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function onSearchKey(e: React.KeyboardEvent) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") browse("");
    if (!q || flat.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const at = Math.min(cursor, flat.length - 1) + (e.key === "ArrowDown" ? 1 : -1);
      setCursor(Math.max(0, Math.min(flat.length - 1, at)));
    }
    if (e.key === "Enter" && active) {
      e.preventDefault();
      onPick(active, "key");
    }
  }

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" strokeWidth={1.8} />
        <input
          ref={searchRef}
          id="restock-search"
          value={text}
          onChange={(e) => browse(e.target.value)}
          onKeyDown={onSearchKey}
          autoComplete="off"
          placeholder={tr("Search oil, filters, sizes…")}
          aria-label={tr("Search products")}
          className="h-12 w-full rounded-full border border-input bg-card pl-11 pr-14 text-base outline-none placeholder:text-muted-foreground focus:border-foreground/40 focus:ring-2 focus:ring-ring/40"
        />
        {text && (
          <button
            type="button"
            aria-label={tr("Clear search")}
            onClick={() => {
              browse("");
              searchRef.current?.focus();
            }}
            className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {!q && categories.length > 1 && (
        <div className="-mx-1 mt-3 flex shrink-0 gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {[null, ...categories].map((c) => (
            <button
              key={c ?? ""}
              type="button"
              aria-pressed={category === c}
              onClick={() => browse("", c)}
              className={cn(
                "inline-flex h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors active:scale-[0.97]",
                category === c ? "border-foreground bg-foreground text-background" : "border-input bg-card hover:bg-secondary"
              )}
            >
              {c ? tidy(c) : <T>All</T>}
            </button>
          ))}
        </div>
      )}

      <div ref={listRef} className="-mx-1 mt-2 min-h-0 flex-1 overflow-y-auto px-1 pb-6">
        {query.isLoading ? (
          <RowsSkeleton />
        ) : query.isError && !units ? (
          <Empty><T>{"Couldn't load products. Check the connection."}</T></Empty>
        ) : rows.length === 0 ? (
          <Empty>{q ? <T vars={{ q }}>{"Nothing matches “{q}”."}</T> : <T>Nothing in here yet.</T>}</Empty>
        ) : (
          <ul className="divide-y">
            {shown.map((r) => (
              <Row key={r.id} row={r} activeId={active?.id} onPick={onPick} />
            ))}
          </ul>
        )}
        {rows.length > limit && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setLimit((n) => n + FIRST)}
              className="h-11 rounded-full border border-input bg-card px-5 text-sm hover:bg-secondary"
            >
              <T>Show more</T>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ row, activeId, onPick }: { row: ProductRow; activeId?: string; onPick: RestockCatalogProps["onPick"] }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5">
      <div className="flex min-w-[200px] flex-1 items-center gap-3.5">
        <span className="grid grid-rows-1 size-14 shrink-0 place-items-center overflow-hidden rounded-[14px] bg-secondary">
          {row.img ? (
            <img src={row.img} alt="" loading="lazy" className="size-full object-contain p-1.5 mix-blend-multiply dark:mix-blend-normal" />
          ) : (
            <Box className="size-6 text-muted-foreground/40" strokeWidth={1.4} />
          )}
        </span>
        <span className="min-w-0">
          <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{row.name}</span>
          {row.sub && <span className="block truncate text-[13px] text-muted-foreground">{row.sub}</span>}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {row.units.map((u) => (
          <SizeButton key={u.id} unit={u} withPrice={sharesName(u, row.units)} active={u.id === activeId} onPick={onPick} />
        ))}
      </div>
    </li>
  );
}

interface SizeButtonProps {
  unit: Unit;
  withPrice: boolean;
  active: boolean;
  onPick: RestockCatalogProps["onPick"];
}

/** One size. Tap = one more. */
function SizeButton({ unit, withPrice, active, onPick }: SizeButtonProps) {
  const line = useRestockDraft((s) => s.lines[s.mode].find((l) => l.unit.id === unit.id));
  const level = stockLevel({ ...unit, toBaseUnit: packSize(unit) });
  return (
    <button
      type="button"
      data-size={unit.id}
      onClick={() => onPick(unit, "tap")}
      className={cn(
        "flex h-14 min-w-[116px] items-center justify-between gap-3 rounded-[14px] border bg-card px-3.5 text-left transition-[transform,border-color] duration-150 active:scale-[0.97] hover:border-foreground/30",
        line && "border-brand ring-1 ring-brand",
        active && "border-foreground ring-2 ring-foreground"
      )}
    >
      <span className="flex flex-col">
        <span className="whitespace-nowrap text-[15px] font-semibold">{sizeLabel(unit)}{withPrice && ` · ${ formatMoney(packPrice(unit)) }`}</span>
        <span
          className={cn(
            "whitespace-nowrap text-[13px] tabular-nums",
            level === "out" ? "text-destructive" : level === "low" ? "text-warning" : "text-muted-foreground"
          )}
        >
          <T vars={{ n: showNumber(toPacks(unit.quantity, unit)) }}>{"{n} left"}</T>
        </span>
      </span>
      {line && line.raw !== null && (
        <span className="grid h-7 min-w-7 place-items-center rounded-full bg-brand px-2 text-[13px] font-bold tabular-nums text-[#121211]">
          {showNumber(toPacks(line.raw, unit))}
        </span>
      )}
    </button>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="grid place-items-center py-24 text-sm text-muted-foreground">{children}</div>;
}

function RowsSkeleton() {
  return (
    <div className="divide-y">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3.5 py-3.5">
          <Skeleton className="size-14 rounded-[14px]" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="ml-auto h-14 w-32 rounded-[14px]" />
        </div>
      ))}
    </div>
  );
}
