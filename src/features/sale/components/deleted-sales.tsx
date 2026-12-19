import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { RotateCcw, Search, Trash2 } from "lucide-react";
import { keepPreviousData } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/use-debounce";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Currency } from "@/components/currency";
import { dateKm, T, useLang, useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { isWalkInSale } from "@/features/pos/utils/walk-in";
import { getDeletedSales } from "../api/sale";
import { convertSaleResponseDtoToSale, getTotal } from "../utils/sale";
import { SaleResponseDto } from "../types/sale.dto";
import { useRestoreSale } from "../hooks/use-delete-sale";

/**
 * The archive: a quiet "Deleted · 3" link under the sales table that opens a
 * sheet of deleted sales. Restore puts one back under its old number.
 */
export function DeletedSales() {
  const [open, setOpen] = useState(false);
  const count = useQuery({
    queryKey: ["sales", "deleted", "count"],
    queryFn: () => getDeletedSales(0, 1),
    select: (p) => p.totalElements,
  });
  if (!count.data) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="ml-3 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <Trash2 className="size-3.5" strokeWidth={1.8} />
        <T vars={{ n: count.data }}>{"Deleted · {n}"}</T>
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-[460px] gap-0 p-0 sm:max-w-[460px]">
          <SheetHeader className="border-b px-5 py-4">
            <SheetTitle className="text-xl font-semibold"><T>Deleted sales</T></SheetTitle>
            <SheetDescription className="text-xs">
              <T>Restore puts a sale back with the same number, and takes its stock off the shelf again.</T>
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-5 pb-2">{open && <DeletedList />}</div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function DeletedList() {
  const tr = useTr();
  const [text, setText] = useState("");
  const q = useDebounce(text.trim(), 250);
  const list = useQuery({
    queryKey: ["sales", "deleted", "list", q],
    queryFn: () => getDeletedSales(0, 50, q),
    placeholderData: keepPreviousData,
  });
  const rows = list.data?.content ?? [];
  return (
    <>
      <div className="relative py-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.8} />
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={tr("Search sales by customer, vehicle, or invoice…")}
          className="h-10 w-full rounded-full border border-input bg-card pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/40"
        />
      </div>
      {list.isLoading ? (
        <div className="space-y-3 py-1">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      ) : rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          {q ? tr("Nothing matches “{q}”.", { q }) : <T>Nothing deleted.</T>}
        </p>
      ) : (
        <ul className={cn("divide-y transition-opacity", list.isPlaceholderData && "opacity-60")}>
          {rows.map((s) => <DeletedRow key={s.id} dto={s} />)}
        </ul>
      )}
    </>
  );
}

function DeletedRow({ dto }: { dto: SaleResponseDto }) {
  const restore = useRestoreSale();
  const lang = useLang((s) => s.lang);
  const tr = useTr();
  const sale = convertSaleResponseDtoToSale(dto);
  const total = getTotal({ items: sale.items, maintenanceServices: sale.maintenance ? sale.maintenance.services : [], discount: sale.discount });
  const who = isWalkInSale(dto.customer, dto.vehicle)
    ? tr("Walk-in")
    : [dto.vehicle?.plateNumber, dto.customer?.name].filter(Boolean).join(" · ");
  const when = dto.deletedAt ? format(new Date(dto.deletedAt), "d MMM, h:mm a", lang === "km" ? { locale: dateKm } : undefined) : "";

  return (
    <li className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="shrink-0 whitespace-nowrap font-mono text-[13px] text-muted-foreground">{dto.id}</span>
          <span className="truncate text-sm font-medium">{who}</span>
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
          <Currency amount={total} /> · <T vars={{ when }}>{"deleted {when}"}</T>
        </div>
      </div>
      <button
        type="button"
        onClick={() => restore.mutate(dto.id)}
        disabled={restore.isPending}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-input bg-card px-3.5 text-sm font-medium transition hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
      >
        <RotateCcw className="size-3.5" strokeWidth={2} /> <T>Restore</T>
      </button>
    </li>
  );
}
