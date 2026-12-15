import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ArrowRight, History } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Unit } from "@/features/unit/types/unit";
import { cn } from "@/lib/utils";
import { dateKm, T, useLang, useTr } from "@/lib/i18n";
import { getRestocks } from "../api/restock";
import { useRestockDraft } from "../store/restock-draft";
import { RestockItemResponseDto } from "../types/restock-item.dto";
import { RestockResponseDto } from "../types/restock.dto";
import { StockUpdate } from "../types/stock-update.enum";
import { amountLabel, sizeLabel } from "../utils/amount";

/** Every restock, newest first. A delivery can be used again as the start of the next one. */
export function RestockHistory() {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const query = useInfiniteQuery({
    queryKey: ["restocks"],
    queryFn: ({ pageParam }) => getRestocks(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, _all, page) => (last.last ? undefined : page + 1),
    enabled: open
  });
  const restocks = (query.data?.pages ?? []).flatMap((p) => p.content);

  return (
    <>
      <button
        type="button"
        aria-label={tr("Restock history")}
        title={tr("Restock history")}
        onClick={() => setOpen(true)}
        className="-mr-2 grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
      >
        <History className="size-5" strokeWidth={1.8} />
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 bg-card p-0 sm:max-w-[460px]">
          <SheetHeader className="px-6 pb-3 pt-6">
            <SheetTitle className="text-[22px] font-bold tracking-tight"><T>Restock history</T></SheetTitle>
            <SheetDescription className="sr-only"><T>Restock history</T></SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
            {query.isLoading ? (
              <div className="space-y-4 pt-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
            ) : query.isError ? (
              <p className="py-16 text-center text-muted-foreground"><T>Try again.</T></p>
            ) : restocks.length === 0 ? (
              <p className="py-16 text-center text-muted-foreground"><T>No restocks yet.</T></p>
            ) : (
              <ul className="divide-y">
                {restocks.map((r) => <Entry key={r.id} restock={r} onUsed={() => setOpen(false)} />)}
              </ul>
            )}
            {query.hasNextPage && (
              <button
                type="button"
                onClick={() => query.fetchNextPage()}
                disabled={query.isFetchingNextPage}
                className="mx-auto mt-4 block h-11 rounded-full border border-input px-5 text-sm hover:bg-secondary disabled:opacity-50"
              >
                <T>{query.isFetchingNextPage ? "Loading…" : "Show more"}</T>
              </button>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function Entry({ restock, onUsed }: { restock: RestockResponseDto; onUsed: () => void }) {
  const lang = useLang((s) => s.lang);
  const { setMode, setLines, lines } = useRestockDraft();
  const came = restock.items.filter((i) => i.status === StockUpdate.RESTOCK);

  function again() {
    // never over a list someone is still typing: those lines stay, the rest are added
    const kept = lines.in;
    const extra = came
      .filter((i) => !kept.some((l) => l.unit.id === i.unit.id))
      .map((i) => ({ unit: i.unit as unknown as Unit, raw: i.quantity }));
    setLines("in", [...kept, ...extra]);
    setMode("in");
    onUsed();
  }

  return (
    <li className="py-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold">
            {format(new Date(restock.createdAt), "d MMM yyyy, HH:mm", lang === "km" ? { locale: dateKm } : undefined)}
          </div>
          <div className="truncate text-[13px] text-muted-foreground">
            {[restock.user?.username, restock.note].filter(Boolean).join(" · ")}
          </div>
        </div>
        {came.length > 0 && (
          <button type="button" onClick={again} className="h-11 shrink-0 rounded-full border border-input px-4 text-sm font-medium hover:bg-secondary">
            <T>Use again</T>
          </button>
        )}
      </div>
      <ul className="mt-2 space-y-1.5">
        {restock.items.map((i) => <EntryLine key={i.id} item={i} />)}
      </ul>
    </li>
  );
}

function EntryLine({ item }: { item: RestockItemResponseDto }) {
  const unit = item.unit as unknown as Unit;
  const packs = (raw: number) => amountLabel(raw, unit);
  const inward = item.status === StockUpdate.RESTOCK;
  return (
    <li className="flex items-baseline justify-between gap-3 text-sm">
      <span className="min-w-0">
        {unit.product.name} <span className="text-muted-foreground">{sizeLabel(unit)}</span>
      </span>
      <span className={cn("shrink-0 font-semibold tabular-nums", inward && "text-success")}>
        {item.status === StockUpdate.COUNT ? (
          <span className="inline-flex items-center gap-1">
            {item.stockBefore !== null && <span className="font-normal text-muted-foreground">{packs(item.stockBefore)}</span>}
            <ArrowRight className="size-3 text-muted-foreground" />
            {packs(item.quantity)}
          </span>
        ) : (
          `${ inward ? "+" : "−" }${ packs(item.quantity) }`
        )}
      </span>
    </li>
  );
}
