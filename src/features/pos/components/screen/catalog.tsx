import { useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Search, Trash2, Wrench, X } from "lucide-react";
import { getCategories } from "@/features/category/api/category";
import { getSubcategories } from "@/features/subcategory/api/subcategory";
import { getUnits, searchUnits } from "@/features/unit/api/unit";
import { getAutoServices } from "@/features/service/api/auto-services";
import { Unit } from "@/features/unit/types/unit";
import { baseLabel, sizeLabel } from "@/features/restock/utils/amount";
import { Item, SellBy } from "@/features/sale/types/item";
import { fullMatchesFirst } from "@/features/pos/utils/search";
import { countOf, sellByOf } from "@/features/pos/utils/sell-by";
import { usePosStore } from "@/features/pos/store/pos";
import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";
import { convertVariableQuantityToDiscreteQuantity } from "@/features/unit/util/convert";
import { ItemContextMenu } from "@/features/item-selector/components/item-context-menu";
import { UnitFormSheet } from "@/features/unit/components/unit-form-sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";
import { T, useTr } from "@/lib/i18n";
import { HeldTickets } from "./held-tickets";

const money = (cents: number) =>
  (cents < 0 ? "−$" : "$") + convertRawCurrencyToDisplayCurrency(Math.abs(cents));

/** "ENGINE OIL" / "engine oil" → "Engine oil" for chips. */
function displayName(name: string) {
  const t = name.trim();
  if (t === t.toUpperCase() || t === t.toLowerCase()) {
    return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
  }
  return t;
}

type Scope =
  | { kind: "all" }
  | { kind: "category"; categoryId: string; subcategoryId?: string }
  | { kind: "services" };

const PAGE = 48;

/**
 * Left side of the POS (doop "POS · desktop"): pill search + held tickets,
 * category chips (a second row of subcategories once one is picked), and the
 * product grid. Tapping a tile adds one; price and qty are changed in the cart.
 */
export function Catalog({ className }: { className?: string }) {
  const [scope, setScope] = useState<Scope>({ kind: "all" });
  const [text, setText] = useState("");
  const q = useDebounce(text.trim(), 200);
  const searchRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const addOneUnit = usePosStore((s) => s.addOneUnit);
  const tr = useTr();

  /** Enter adds the first match, so a paper receipt can be typed in without the mouse. */
  async function addFirst() {
    const query = text.trim();
    if (!query) return;
    const found = await queryClient.fetchQuery({ ...searchQuery(query), staleTime: 30_000 }).catch(() => []);
    if (found.length > 0) addOneUnit(found[0]);
  }

  // ⌘K / Ctrl+K focuses search; "/" too when not typing elsewhere
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("input,textarea,[contenteditable]");
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const categories = useQuery({ queryKey: ["categories"], queryFn: () => getCategories() });
  const visibleCategories = useMemo(
    () => (categories.data ?? []).filter((c) => (c.subcategoryCount ?? 0) > 0),
    [categories.data]
  );
  const categoryId = scope.kind === "category" ? scope.categoryId : undefined;
  const subcategories = useQuery({
    queryKey: ["subcategories", { categoryId }],
    queryFn: () => getSubcategories({ q: undefined, categoryId }),
    enabled: !!categoryId,
  });

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" strokeWidth={1.8} />
          <input
            ref={searchRef}
            data-pos-search
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setText("");
              if (e.key === "Enter" && !e.nativeEvent.isComposing) addFirst();
            }}
            placeholder={tr("Search oil, filters, sizes…")}
            className="h-12 w-full rounded-full border border-input bg-card pl-11 pr-16 text-[15px] outline-none placeholder:text-muted-foreground focus:border-foreground/40 focus:ring-2 focus:ring-ring/40"
          />
          {text ? (
            <button
              type="button"
              aria-label={tr("Clear search")}
              onClick={() => setText("")}
              className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-4 pointer-coarse:hidden top-1/2 -translate-y-1/2 rounded-md bg-secondary px-1.5 py-0.5 font-sans text-[11px] text-muted-foreground">
              ⌘K
            </kbd>
          )}
        </div>
        <HeldTickets />
      </div>

      {!q && (
        <div className="mt-3 flex flex-col gap-2">
          <ChipRow>
            <Chip active={scope.kind === "all"} onClick={() => setScope({ kind: "all" })}>
              <T>All</T>
            </Chip>
            <Chip active={scope.kind === "services"} onClick={() => setScope({ kind: "services" })}>
              <Wrench className="size-4" strokeWidth={1.8} /> <T>Services</T>
            </Chip>
            {categories.isLoading &&
              [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-28 shrink-0 rounded-full" />)}
            {visibleCategories.map((c) => (
              <Chip
                key={c.id}
                active={scope.kind === "category" && scope.categoryId === c.id}
                onClick={() => setScope({ kind: "category", categoryId: c.id })}
              >
                {displayName(c.name)}
              </Chip>
            ))}
          </ChipRow>
          {scope.kind === "category" && (subcategories.data?.length ?? 0) > 1 && (
            <ChipRow className="gap-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
              <SubChip
                active={!scope.subcategoryId}
                onClick={() => setScope({ kind: "category", categoryId: scope.categoryId })}
              >
                <T>Everything</T>
              </SubChip>
              {subcategories.data!.map((s) => (
                <SubChip
                  key={s.id}
                  active={scope.subcategoryId === s.id}
                  onClick={() => setScope({ kind: "category", categoryId: scope.categoryId, subcategoryId: s.id })}
                >
                  {displayName(s.name)}
                </SubChip>
              ))}
            </ChipRow>
          )}
        </div>
      )}

      <div className="mt-2 min-h-0 flex-1 overflow-y-auto pb-6 pt-1 -mx-1 px-1">
        {q ? (
          <SearchGrid q={q} />
        ) : scope.kind === "services" ? (
          <ServicesGrid />
        ) : (
          <UnitsGrid
            categoryId={scope.kind === "category" ? scope.categoryId : undefined}
            subcategoryId={scope.kind === "category" ? scope.subcategoryId : undefined}
          />
        )}
      </div>
    </div>
  );
}

/**
 * A sideways-scrolling row of chips. The edge that has more chips past it
 * fades out, so it reads as "there is more this way".
 */
function ChipRow({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const left = el.scrollLeft > 2;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const c of Array.from(el.children)) ro.observe(c);
    const mo = new MutationObserver(measure);
    mo.observe(el, { childList: true });
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
      mo.disconnect();
    };
  }, []);
  const mask = `linear-gradient(to right, ${more.left ? "transparent" : "#000"}, #000 40px, #000 calc(100% - 56px), ${more.right ? "transparent" : "#000"})`;
  return (
    <div
      ref={ref}
      style={{ maskImage: mask, WebkitMaskImage: mask }}
      className={cn("-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]", className)}
    >
      {children}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors active:scale-[0.97]",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-input bg-card text-foreground hover:bg-secondary"
      )}
    >
      {children}
    </button>
  );
}

function SubChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 shrink-0 items-center rounded-full px-3 text-[13px] whitespace-nowrap transition-colors",
        active ? "bg-secondary font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

const GRID = "grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(200px,1fr))]";

function GridSkeleton() {
  return (
    <div className={GRID}>
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="rounded-[20px] border bg-card p-2">
          <Skeleton className="aspect-[16/10] w-full rounded-[14px]" />
          <div className="space-y-2 p-2 pt-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="mt-3 h-6 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="grid place-items-center py-24 text-sm text-muted-foreground">{children}</div>;
}

function UnitsGrid({ categoryId, subcategoryId }: { categoryId?: string; subcategoryId?: string }) {
  const query = useInfiniteQuery({
    queryKey: ["pos-units", { categoryId, subcategoryId }],
    queryFn: ({ pageParam }) =>
      getUnits({ page: pageParam, size: PAGE, categoryId, subcategoryId, sort: "popular" }),
    initialPageParam: 0,
    getNextPageParam: (last, _all, page) => (last.last ? undefined : page + 1),
  });
  const units = (query.data?.pages ?? []).flatMap((p) => p.content) as unknown as Unit[];

  if (query.isLoading) return <GridSkeleton />;
  if (query.isError) return <Empty><T>Couldn't load products. Check the connection.</T></Empty>;
  if (units.length === 0) return <Empty><T>Nothing in here yet.</T></Empty>;

  return (
    <>
      <div className={GRID}>
        {units.map((u) => (
          <UnitTile key={u.id} unit={u} />
        ))}
      </div>
      {query.hasNextPage && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
            className="h-10 rounded-full border border-input bg-card px-5 text-sm hover:bg-secondary disabled:opacity-50"
          >
            <T>{query.isFetchingNextPage ? "Loading…" : "Show more"}</T>
          </button>
        </div>
      )}
    </>
  );
}

const searchQuery = (q: string) => ({
  queryKey: ["pos-unit-search", q],
  queryFn: async () => fullMatchesFirst((await searchUnits(q, 50)) as unknown as Unit[], q)
});

function SearchGrid({ q }: { q: string }) {
  const query = useQuery(searchQuery(q));
  if (query.isLoading) return <GridSkeleton />;
  if (query.isError) return <Empty><T>Search failed. Try again.</T></Empty>;
  const units = query.data ?? [];
  if (units.length === 0) return <Empty><T vars={{ q }}>{"Nothing matches “{q}”."}</T></Empty>;
  return (
    <div className={GRID}>
      {units.map((u) => (
        <UnitTile key={u.id} unit={u} />
      ))}
    </div>
  );
}

/** One less of this unit: comes off its newest line, and a line at zero goes. */
function takeOne(unit: Unit) {
  const { items, setItemCount } = usePosStore.getState();
  const line = items.filter((i) => i.unit.id === unit.id).at(-1);
  if (line) setItemCount(line.id, countOf(line) - 1);
}

/** "2", "3 L" or "2 + 3 L" for the badge; empty when none is on the sale. */
function inCart(items: Item[], unit: Unit) {
  const lines = items.filter((i) => i.unit.id === unit.id);
  const sum = (by: SellBy) => Math.round(lines.reduce((n, i) => (sellByOf(i) === by ? n + countOf(i) : n), 0) * 1000) / 1000;
  const [packs, base] = [sum("pack"), sum("base")];
  return [packs && String(packs), base && `${ base } ${ baseLabel(unit) }`].filter(Boolean).join(" + ");
}

/**
 * Product tile: a big picture well on top, then the name, what size it is and
 * the price. Tap = +1. A size without a picture (or one that fails to load)
 * shows its size in the well instead, so every tile keeps the same shape.
 */
function UnitTile({ unit }: { unit: Unit }) {
  const addOneUnit = usePosStore((s) => s.addOneUnit);
  // select a string, not a fresh array (a new array each render loops zustand v5)
  const count = usePosStore((s) => inCart(s.items, unit));
  const lastOne = usePosStore((s) => s.items.filter((i) => i.unit.id === unit.id).length === 1 && countOf(s.items.find((i) => i.unit.id === unit.id)!) <= 1);
  const [editOpen, setEditOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const [broken, setBroken] = useState(false);
  const tr = useTr();
  const [leftBefore, leftAfter] = tr("{n} left").split("{n}");

  const variable = unit.product.variable;
  const packPrice = variable ? Math.round((unit.price * unit.toBaseUnit) / 1000) : unit.price;
  const size = sizeLabel(unit);
  const stock = convertVariableQuantityToDiscreteQuantity(unit.quantity, unit.toBaseUnit || 1000);
  const stockTone = stock <= 0 ? "text-destructive" : stock <= 5 ? "text-warning" : "text-muted-foreground";
  const picture = !!unit.img && !broken;

  return (
    <>
      <ItemContextMenu label="unit" name={unit.product.name} onEdit={() => setEditOpen(true)}>
        <div className="relative h-full">
        <button
          type="button"
          onClick={() => {
            addOneUnit(unit);
            setBump((b) => b + 1);
          }}
          className={cn(
            "group relative flex h-full w-full flex-col rounded-[20px] border bg-card p-2 text-left transition-[transform,border-color,box-shadow] duration-150 active:scale-[0.98] hover:border-foreground/25",
            count && "border-brand ring-2 ring-brand"
          )}
        >
          <span className="relative grid aspect-[16/10] w-full place-items-center overflow-hidden rounded-[14px] bg-secondary">
            {picture ? (
              <img
                src={unit.img}
                alt=""
                loading="lazy"
                draggable={false}
                onError={() => setBroken(true)}
                className="absolute inset-0 h-full w-full object-contain p-2.5 transition-transform duration-200 group-hover:scale-[1.04]"
              />
            ) : (
              <span className="px-4 text-center text-2xl font-bold tracking-tight text-foreground/40">{size || unit.name}</span>
            )}
            {count && (
              <span
                key={bump}
                className="absolute right-2 top-2 grid h-8 min-w-8 place-items-center rounded-full bg-brand px-2 text-sm font-bold tabular-nums text-[#121211] shadow-[0_0_0_3px_var(--secondary)] animate-in zoom-in-50 duration-200"
              >
                {count}
              </span>
            )}
          </span>
          <span className="flex flex-1 flex-col px-1.5 pb-1 pt-2.5">
            <span className="line-clamp-2 text-[15px] font-semibold leading-snug text-foreground" title={unit.product.name}>
              {unit.product.name}
            </span>
            <span className="mt-1.5 flex min-w-0 items-center gap-2 text-sm">
              {size && <span className="shrink-0 rounded-md bg-secondary px-2 py-0.5 font-medium text-foreground">{size}</span>}
              {unit.product.identifier && (
                <span className="truncate text-foreground/70" title={unit.product.identifier}>{unit.product.identifier}</span>
              )}
            </span>
            <span className="mt-auto flex items-end justify-between gap-2 pt-2.5">
              <span className="text-xl font-bold tabular-nums tracking-tight text-foreground">{money(packPrice)}</span>
              <span className={cn("pb-0.5 text-sm tabular-nums", stockTone)}>
                {leftBefore}<span className="font-semibold">{Math.round(stock * 10) / 10}</span>{leftAfter}
              </span>
            </span>
          </span>
        </button>
        {count && (
          <button
            type="button"
            aria-label={lastOne ? tr("Remove {name}", { name: unit.product.name }) : tr("One less {name}", { name: unit.product.name })}
            onClick={() => takeOne(unit)}
            className="absolute left-4 top-4 grid size-9 place-items-center rounded-full bg-card/90 text-foreground shadow-sm ring-1 ring-border backdrop-blur transition hover:bg-card active:scale-90 animate-in zoom-in-50 duration-200"
          >
            {lastOne ? <Trash2 className="size-4 text-destructive" strokeWidth={2} /> : <Minus className="size-4" strokeWidth={2.4} />}
          </button>
        )}
        </div>
      </ItemContextMenu>
      {editOpen && (
        <UnitFormSheet open={editOpen} onOpenChange={setEditOpen} unitId={unit.id} existingImg={unit.img} />
      )}
    </>
  );
}

function ServicesGrid() {
  const services = useQuery({ queryKey: ["auto-services"], queryFn: () => getAutoServices() });
  const chosen = usePosStore((s) => s.maintenance.services);
  const toggleService = usePosStore((s) => s.toggleService);

  if (services.isLoading) return <GridSkeleton />;
  const list = (services.data ?? []).filter((s) => s.active !== false);
  if (list.length === 0) return <Empty><T>No services set up yet.</T></Empty>;

  return (
    <div className={GRID}>
      {list.map((s) => {
        const on = chosen.some((m) => m.service.id === s.id);
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => toggleService(s)}
            className={cn(
              "flex min-h-[132px] flex-col rounded-[18px] border bg-card p-4 text-left transition active:scale-[0.98] hover:border-foreground/25",
              on && "border-foreground ring-1 ring-foreground"
            )}
          >
            <span className="grid size-10 place-items-center rounded-xl bg-secondary">
              <Wrench className="size-[18px]" strokeWidth={1.8} />
            </span>
            <span className="mt-3 text-[15px] font-semibold leading-snug">{s.name}</span>
            <span className="mt-auto flex items-end justify-between pt-2">
              <span className="text-xl font-bold tabular-nums">{money(s.price)}</span>
              {on && <span className="text-[13px] font-medium"><T>Added</T></span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
