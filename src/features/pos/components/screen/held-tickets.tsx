import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Pause } from "lucide-react";
import { format, isBefore, startOfDay } from "date-fns";
import { getSales, paySale } from "@/features/sale/api/sale";
import { SaleResponseDto } from "@/features/sale/types/sale.dto";
import { StatusEnum } from "@/features/sale/types/sale";
import { saleTotal } from "@/features/sale/components/sales-history";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const money = (c: number) => "$" + convertRawCurrencyToDisplayCurrency(c);

/**
 * "Held · N": sales put on Hold (customer still owes). The cashier sees who
 * owes what and by when, and can settle one in a tap when they come back.
 */
export function HeldTickets() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const held = useQuery({
    queryKey: ["sales", "held"],
    queryFn: () => getSales({ page: 0, status: StatusEnum.HOLD }),
    refetchInterval: 60_000,
  });
  const pay = useMutation({
    mutationFn: (id: string) => paySale(id),
    onSuccess: (s) => {
      toast.success(`${s.id} paid in full`);
      qc.invalidateQueries({ queryKey: ["sales"] });
    },
  });

  const list = held.data?.content ?? [];
  const n = held.data?.totalElements ?? 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full border border-input bg-card px-5 text-sm font-semibold hover:bg-secondary"
        >
          <Pause className="size-4" strokeWidth={2.2} />
          Held{n > 0 && <span className="tabular-nums">· {n}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[380px] rounded-2xl p-1.5">
        <div className="px-2.5 pb-1.5 pt-1 text-xs text-muted-foreground">Still owed</div>
        {held.isLoading ? (
          <div className="space-y-2 p-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">Nobody owes anything.</p>
        ) : (
          <ul className="max-h-[360px] overflow-y-auto">
            {list.map((s) => (
              <HeldRow key={s.id} s={s} onPay={() => pay.mutate(String(s.id))} paying={pay.isPending && pay.variables === String(s.id)} onOpen={() => setOpen(false)} />
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

function HeldRow({ s, onPay, paying, onOpen }: { s: SaleResponseDto; onPay: () => void; paying: boolean; onOpen: () => void }) {
  // two taps: settling a debt should never be a mis-tap
  const [sure, setSure] = useState(false);
  const owes = Math.max(0, saleTotal(s) - (s.paidAmount ?? 0));
  const due = s.dueAt ? new Date(s.dueAt) : null;
  const late = due && isBefore(startOfDay(due), startOfDay(new Date()));
  const plate = s.vehicle?.plateNumber && s.vehicle.plateNumber !== "-" ? s.vehicle.plateNumber : null;
  return (
    <li className="flex items-center gap-2 rounded-xl px-2.5 py-2 hover:bg-secondary">
      <Link to={"/sales/" + s.id} onClick={onOpen} className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">
          {s.customer?.name || "Walk-in"}
          {plate && <span className="font-mono text-muted-foreground"> · {plate}</span>}
        </div>
        <div className={cn("text-xs text-muted-foreground", late && "text-destructive")}>
          Owes {money(owes)}
          {due && <> · by {format(due, "EEE d MMM")}</>}
        </div>
      </Link>
      <Button
        variant={sure ? "default" : "secondary"}
        onClick={() => (sure ? onPay() : setSure(true))}
        onBlur={() => setSure(false)}
        disabled={paying}
        className={cn("h-10 min-w-[84px] rounded-full", sure && "bg-success text-white hover:bg-success/90")}
      >
        {paying ? "…" : sure ? `Got ${money(owes)}?` : "Paid"}
      </Button>
    </li>
  );
}
