import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SlidersHorizontal } from "lucide-react";
import { DatePickerInput } from "@/components/ui/datepicker-input";
import { cn } from "@/lib/utils";
import { PaymentType } from "../types/sale";
import { endOfDay, isSameDay, startOfDay, subDays } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { getUsers } from "@/features/user/api/user";
import { Route } from "@/app/routes/_protected_layout/_dashboard_layout/sales";
import { SaleFilter } from "../types/sale-filter";
import { useNavigate } from "@tanstack/react-router";
import { T, useTr } from "@/lib/i18n";
import { Segmented } from "./segmented";

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-[13px] font-medium text-foreground/70">{children}</p>;
}

/** Chip that reads clearly as on or off on the glass. */
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "h-8 rounded-full px-3.5 text-[13px] font-medium transition-[background-color,color,transform] active:scale-95",
        on ? "bg-foreground text-background" : "bg-foreground/[0.07] text-foreground/75 hover:bg-foreground/[0.12] hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

type Range = "today" | "7d" | "30d";

function rangeOf(r: Range): [Date, Date] {
  const today = new Date();
  const from = r === "today" ? today : subDays(today, r === "7d" ? 6 : 29);
  return [startOfDay(from), endOfDay(today)];
}

/** Date, payment and staff filters. Paid / owes lives in the tabs above the table. */
export function SalesPopupFilter() {
  const search: SaleFilter = Route.useSearch();
  const navigate = useNavigate({ from: "/sales" });
  const tr = useTr();
  const users = useQuery({ queryKey: ["users"], queryFn: () => getUsers() });

  const set = (patch: Partial<SaleFilter>) => navigate({ search: { ...search, ...patch, page: 0 } });
  const from = search.createdAtFrom;
  const to = search.createdAtTo;
  const count = [from || to, search.paymentType, search.userId].filter(Boolean).length;
  const preset = (["today", "7d", "30d"] as Range[]).find((r) => {
    const [a, b] = rangeOf(r);
    return from && to && isSameDay(from, a) && isSameDay(to, b);
  });

  const dateCls =
    "h-10 w-full rounded-[10px] border-transparent bg-foreground/[0.07] px-3 text-[13px] shadow-none hover:bg-foreground/[0.11] dark:bg-foreground/[0.07] dark:hover:bg-foreground/[0.11]";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className={cn("h-10 gap-1.5 rounded-[10px] px-3.5", count > 0 && "border-foreground/40")}>
          <SlidersHorizontal className="size-4" strokeWidth={1.8} />
          <T>Filter</T>
          {count > 0 && (
            <span className="grid h-[18px] min-w-[18px] place-items-center rounded-[5px] bg-foreground px-1 text-[11px] font-semibold tabular-nums text-background">
              {count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={16}
        className={cn(
          "w-[380px] overflow-hidden rounded-[22px] border-0 p-0 text-foreground",
          // same glass as the trays: tinted, blurred, hairline edge, soft long shadow
          "bg-card/75 ring-1 ring-black/[0.06] backdrop-blur-2xl backdrop-saturate-[1.8] dark:bg-card/70 dark:ring-white/10",
          "shadow-[0_24px_70px_-20px_rgba(18,18,17,.35),inset_0_1px_0_rgba(255,255,255,.6)] dark:shadow-[0_24px_70px_-16px_rgba(0,0,0,.85),inset_0_1px_0_rgba(255,255,255,.06)]",
          "data-[state=open]:duration-300 data-[state=open]:ease-[cubic-bezier(.2,1.2,.4,1)] data-[state=open]:zoom-in-90"
        )}
      >
        <div className="flex items-center justify-between px-5 pb-1 pt-4">
          <p className="text-[15px] font-semibold"><T>Filters</T></p>
          <button
            type="button"
            disabled={count === 0}
            onClick={() => set({ createdAtFrom: undefined, createdAtTo: undefined, paymentType: undefined, userId: undefined })}
            className="rounded-full px-2.5 py-1 text-[13px] font-medium text-foreground hover:bg-foreground/[0.07] disabled:pointer-events-none disabled:text-foreground/35"
          >
            <T>Clear all</T>
          </button>
        </div>

        <div className="space-y-5 px-5 pb-5 pt-3">
          <div>
            <FieldLabel><T>Date</T></FieldLabel>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {(
                [
                  ["today", "Today"],
                  ["7d", "Last 7 days"],
                  ["30d", "Last 30 days"],
                ] as [Range, string][]
              ).map(([r, label]) => (
                <Chip
                  key={r}
                  on={preset === r}
                  onClick={() => {
                    if (preset === r) return set({ createdAtFrom: undefined, createdAtTo: undefined });
                    const [a, b] = rangeOf(r);
                    set({ createdAtFrom: a, createdAtTo: b });
                  }}
                >
                  {tr(label)}
                </Chip>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <DatePickerInput
                className={dateCls}
                formatString="d MMM yyyy"
                placeholder={tr("From")}
                value={from}
                onChange={(v) => set({ createdAtFrom: v ? startOfDay(v) : undefined })}
              />
              <DatePickerInput
                className={dateCls}
                formatString="d MMM yyyy"
                placeholder={tr("To")}
                value={to}
                // "to 17 Dec" includes the 17th
                onChange={(v) => set({ createdAtTo: v ? endOfDay(v) : undefined })}
              />
            </div>
          </div>

          <div>
            <FieldLabel><T>Payment type</T></FieldLabel>
            <Segmented
              size="sm"
              value={search.paymentType ?? PaymentType.NONE}
              onChange={(v) => set({ paymentType: v || undefined })}
              options={[
                { value: PaymentType.NONE, label: <T>Any</T> },
                { value: PaymentType.CASH, label: <T>Cash</T> },
                { value: PaymentType.BANK, label: <T>Bank</T> },
              ]}
            />
          </div>

          <div>
            <FieldLabel><T>By staff</T></FieldLabel>
            <div className="flex flex-wrap gap-1.5">
              <Chip on={!search.userId} onClick={() => set({ userId: undefined })}>
                <T>Anyone</T>
              </Chip>
              {users.data?.map((u) => (
                <Chip key={u.id} on={search.userId === u.id} onClick={() => set({ userId: search.userId === u.id ? undefined : u.id })}>
                  {u.username}
                </Chip>
              ))}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
