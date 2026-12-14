import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowLeft, Trash } from "lucide-react";
import { usePosStore } from "../../pos/store/pos";
import { SaleRequestDto, SaleResponseDto } from "@/features/sale/types/sale.dto";
import { PaymentType, StatusEnum } from "@/features/sale/types/sale";
import { convertPosStoreToSaleRequestDto } from "../../pos/utils/pos";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useItemSelectionStore } from "@/features/item-selector/store/item-selection";
import { ItemSelectionEnum } from "@/features/item-selector/types/item-selection-enum";
import { toastError } from "@/lib/toast";
import { getTotal } from "@/features/sale/utils/sale";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useState } from "react";
import { useAuth } from "react-oidc-context";
import { addDays, format, startOfDay } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";

interface PosActionsProps {
  className?: string;
  saleId?: string;
  handlePayment: (saleRequestDto: SaleRequestDto) => Promise<SaleResponseDto>;
}

type Step = "pay" | "hold";

const money = (cents: number) => "$" + convertRawCurrencyToDisplayCurrency(cents);

/**
 * Pay is one tray with two steps (Family-style: the tray resizes, nothing stacks):
 *  - pay:  the total, then "Paid in full" (one tap).
 *  - hold: what they paid now (optional deposit) + a due date → "still owes".
 * No payment-method picker: shops record the money as received (owner, 2026-12).
 * paymentType is still required by the API, so it is sent as CASH.
 */
export function POSActions({ saleId, className, handlePayment }: PosActionsProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("pay");
  const pos = usePosStore();
  const { items, maintenance, discount, resetPos, dueAt, setDueAt, paidAmount, setPaidAmount } = pos;
  const { setSelector } = useItemSelectionStore();
  const navigate = useNavigate();
  const auth = useAuth();
  const userId = auth.user?.profile?.sub || "";

  const total = getTotal({ items, maintenanceServices: maintenance.services, discount });
  const owes = Math.max(0, total - paidAmount);
  const isEmpty = items.length === 0 && maintenance.services.length === 0;

  const saleMutation = useMutation({
    mutationFn: (dto: SaleRequestDto) => {
      if (saleId) dto.id = saleId;
      return handlePayment(dto);
    },
    onError: (error) => toastError(error.message),
  });

  function validate(): boolean {
    if (!pos.customer.id || !pos.vehicle.id) {
      toastError("Pick a customer and vehicle first");
      return false;
    }
    if (items.length === 0 && maintenance.services.length === 0) {
      toastError("Cart is empty");
      return false;
    }
    if (!userId) {
      toastError("Not signed in");
      return false;
    }
    if (total < 0) {
      toastError("Total is negative");
      return false;
    }
    return true;
  }

  function openTray(initial: Step) {
    if (!validate()) return;
    setStep(initial);
    if (initial === "hold" && startOfDay(dueAt) <= startOfDay(new Date())) {
      setDueAt(addDays(startOfDay(new Date()), 7));
    }
    setOpen(true);
  }

  async function submit(status: StatusEnum) {
    if (status === StatusEnum.HOLD && paidAmount > total) {
      toastError("Paid now is more than the total");
      return;
    }
    const dto = convertPosStoreToSaleRequestDto(
      { ...pos, serviceSelectorItems: [], isInit: false },
      status,
      PaymentType.CASH,
      userId
    );
    const data = await saleMutation.mutateAsync(dto);
    setOpen(false);
    resetPos();
    setSelector(ItemSelectionEnum.CATEGORY);
    navigate({ to: "/sales/" + data.id + "?print=true" });
  }

  const pending = saleMutation.isPending;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button
        size="lg"
        disabled={isEmpty}
        onClick={() => openTray("pay")}
        className="flex-1 h-11 rounded-full text-[15px] font-semibold tabular-nums"
      >
        {isEmpty ? "Add items" : <>Pay {money(total)}</>}
      </Button>
      <Button
        size="lg"
        variant="secondary"
        disabled={isEmpty}
        onClick={() => openTray("hold")}
        className="h-11 rounded-full px-5 text-[15px] font-medium"
      >
        Hold
      </Button>
      {!isEmpty && (
        <Button
          onClick={() => resetPos()}
          size="icon"
          variant="ghost"
          className="size-11 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          aria-label="Clear sale"
          title="Clear sale"
        >
          <Trash className="size-4" strokeWidth={1.8} />
        </Button>
      )}

      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent className="sm:max-w-[420px] rounded-[28px] p-6 gap-5 overflow-hidden">
          <div className="flex items-start gap-3">
            {step === "hold" && (
              <button
                type="button"
                onClick={() => setStep("pay")}
                className="mt-0.5 -ml-1 grid size-8 place-items-center rounded-full hover:bg-muted"
                aria-label="Back"
              >
                <ArrowLeft className="size-4" />
              </button>
            )}
            <div className="min-w-0">
              <DialogDescription className="text-xs truncate">
                {[pos.customer.name, pos.vehicle.plateNumber !== "-" ? pos.vehicle.plateNumber : null]
                  .filter(Boolean)
                  .join(" · ")}
              </DialogDescription>
              <DialogTitle className="text-xl font-semibold">
                {step === "pay" ? "Pay" : "Hold"}
              </DialogTitle>
            </div>
          </div>

          <div key={step} className="flex flex-col gap-5 animate-in fade-in slide-in-from-right-3 duration-200">
            {step === "pay" ? (
              <>
                <ul className="flex flex-col gap-2 text-sm max-h-48 overflow-y-auto">
                  {items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-3">
                      <span className="truncate">
                        {i.unit.product?.name ? `${i.unit.product.name} · ` : ""}
                        {i.unit.name} × {i.quantity}
                      </span>
                      <b className="tabular-nums shrink-0">
                        {money(i.price * i.quantity - i.discount)}
                      </b>
                    </li>
                  ))}
                  {maintenance.services.map((s) => (
                    <li key={s.service.id} className="flex justify-between gap-3">
                      <span className="truncate">{s.service.name}</span>
                      <b className="tabular-nums shrink-0">{money(s.price - s.discount)}</b>
                    </li>
                  ))}
                  {discount > 0 && (
                    <li className="flex justify-between text-muted-foreground">
                      <span>Discount</span>
                      <span className="tabular-nums">−{money(discount)}</span>
                    </li>
                  )}
                </ul>
                <div className="border-t pt-4 text-center">
                  <div className="text-5xl font-semibold tracking-tight tabular-nums">{money(total)}</div>
                </div>
                <div className="flex flex-col gap-2">
                  <Button
                    size="lg"
                    disabled={pending}
                    onClick={() => submit(StatusEnum.PAID)}
                    className="h-14 rounded-full text-base font-semibold"
                  >
                    Paid in full
                  </Button>
                  <Button
                    size="lg"
                    variant="secondary"
                    disabled={pending}
                    onClick={() => setStep("hold")}
                    className="h-12 rounded-full"
                  >
                    Hold · they owe
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <label htmlFor="paid-now" className="text-xs text-muted-foreground">
                    They paid now
                  </label>
                  <div className="flex items-center rounded-2xl bg-muted px-4 h-16 focus-within:ring-2 focus-within:ring-ring">
                    <span className="text-3xl font-semibold text-muted-foreground">$</span>
                    <input
                      id="paid-now"
                      inputMode="decimal"
                      autoFocus
                      value={paidAmount ? convertRawCurrencyToDisplayCurrency(paidAmount).replace(/\.00$/, "") : ""}
                      placeholder="0"
                      onChange={(e) => {
                        const v = Number(e.target.value.replace(/[^0-9.]/g, ""));
                        setPaidAmount(Number.isFinite(v) ? Math.round(v * 100) : 0);
                      }}
                      className="w-full bg-transparent text-3xl font-semibold tabular-nums outline-none pl-1"
                    />
                  </div>
                  <div className="flex gap-2">
                    {[
                      { label: "Nothing", cents: 0 },
                      { label: "Half", cents: Math.round(total / 2) },
                    ].map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => setPaidAmount(q.cents)}
                        className={cn(
                          "h-9 rounded-full border px-4 text-sm transition-colors",
                          paidAmount === q.cents ? "bg-foreground text-background border-foreground" : "hover:bg-muted"
                        )}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-4 flex items-baseline justify-between">
                  <span className="font-medium">Still owes</span>
                  <span className="text-4xl font-semibold tracking-tight tabular-nums text-destructive">
                    {money(owes)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Pay by</span>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className="rounded-full font-semibold">
                        {format(dueAt, "EEE d MMM")}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dueAt}
                        onSelect={(d) => d && setDueAt(d)}
                        disabled={{ before: new Date() }}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="flex gap-2 -mt-2 justify-end">
                  {[3, 7, 14, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDueAt(addDays(startOfDay(new Date()), d))}
                      className="h-7 rounded-full border px-3 text-xs text-muted-foreground hover:bg-muted"
                    >
                      {d === 7 ? "1 week" : d === 14 ? "2 weeks" : d === 30 ? "1 month" : `${d} days`}
                    </button>
                  ))}
                </div>

                <Button
                  size="lg"
                  disabled={pending}
                  onClick={() => submit(StatusEnum.HOLD)}
                  className="h-14 rounded-full text-base font-semibold"
                >
                  Hold · owes {money(owes)}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
