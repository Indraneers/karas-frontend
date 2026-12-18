import { toast } from "sonner";
import { printInvoice } from "@/features/invoice/utils/print-invoice";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CalendarClock, X, Pause } from "lucide-react";
import { itemCount, usePosStore } from "../../pos/store/pos";
import { SaleRequestDto, SaleResponseDto } from "@/features/sale/types/sale.dto";
import { PaymentType, StatusEnum } from "@/features/sale/types/sale";
import { convertPosStoreToSaleRequestDto } from "../../pos/utils/pos";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useItemSelectionStore } from "@/features/item-selector/store/item-selection";
import { ItemSelectionEnum } from "@/features/item-selector/types/item-selection-enum";
import { toastError } from "@/lib/toast";
import { getTotal } from "@/features/sale/utils/sale";
import { GlassTray } from "@/components/glass-tray";
import { Input } from "@/components/ui/input";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "react-oidc-context";
import { addDays, format, startOfDay } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatMoney } from "@/features/currency/utils/currency";
import { Keypad } from "@/features/restock/components/keypad";
import { isTouch } from "@/features/restock/components/amount-box";
import { isWalkInCustomer } from "@/features/pos/utils/walk-in";
import { T, dateKm, trNow, useLang, useTr } from "@/lib/i18n";

interface PosActionsProps {
  className?: string;
  saleId?: string;
  handlePayment: (saleRequestDto: SaleRequestDto) => Promise<SaleResponseDto>;
}

type Step = "pay" | "hold";

/** Pay or Hold was pressed before anyone was attached: where to go once someone is. */
export interface PickCustomerDetail {
  then?: Step;
}

const money = formatMoney;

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
  const tr = useTr();
  const lang = useLang((s) => s.lang);
  const dateOpts = lang === "km" ? { locale: dateKm } : undefined;

  const total = getTotal({ items, maintenanceServices: maintenance.services, discount });
  const owes = Math.max(0, total - paidAmount);
  const count = items.reduce((n, i) => n + itemCount(i), 0) + maintenance.services.length;
  const isEmpty = items.length === 0 && maintenance.services.length === 0;

  const saleMutation = useMutation({
    mutationFn: (dto: SaleRequestDto) => {
      if (saleId) dto.id = saleId;
      return handlePayment(dto);
    },
    onError: (error) => toastError(error.message),
  });

  function validate(then: Step): boolean {
    // read fresh: this also runs right after a customer is attached
    const { customer, vehicle } = usePosStore.getState();
    if (!customer.id || !vehicle.id) {
      // straight into "Who's this for?" rather than an error; once someone is
      // attached the tray comes back here (karas:continue-pay)
      window.dispatchEvent(new CustomEvent<PickCustomerDetail>("karas:pick-customer", { detail: { then } }));
      return false;
    }
    if (items.length === 0 && maintenance.services.length === 0) {
      toastError(trNow("Cart is empty"));
      return false;
    }
    if (!userId) {
      toastError(trNow("Not signed in"));
      return false;
    }
    if (total < 0) {
      toastError(trNow("Total is negative"));
      return false;
    }
    return true;
  }

  const openTrayRef = useRef(openTray);
  openTrayRef.current = openTray;

  /** Hold always gets a future "pay by" date (default a week out). */
  function goHold() {
    setStep("hold");
    if (startOfDay(dueAt) <= startOfDay(new Date())) {
      setDueAt(addDays(startOfDay(new Date()), 7));
    }
  }

  function openTray(initial: Step) {
    if (!validate(initial)) return;
    setStep(initial);
    if (initial === "hold" && startOfDay(dueAt) <= startOfDay(new Date())) {
      setDueAt(addDays(startOfDay(new Date()), 7));
    }
    setOpen(true);
  }

  async function submit(status: StatusEnum) {
    if (saleMutation.isPending) return;
    if (status === StatusEnum.HOLD && paidAmount > total) {
      toastError(trNow("Paid now is more than the total"));
      return;
    }
    // paying everything in the Hold step is simply paid in full
    if (status === StatusEnum.HOLD && total > 0 && paidAmount >= total) status = StatusEnum.PAID;
    const dto = convertPosStoreToSaleRequestDto(
      { ...pos, serviceSelectorItems: [], isInit: false },
      status,
      PaymentType.CASH,
      userId
    );
    let data: SaleResponseDto;
    try {
      data = await saleMutation.mutateAsync(dto);
    } catch {
      return; // onError already told them; the tray stays open with the cart intact
    }
    setOpen(false);
    // editing an existing sale: leaving the screen restores the parked new-sale draft
    if (!saleId) resetPos();
    setSelector(ItemSelectionEnum.CATEGORY);
    // done: back to the sales list with the receipt printing on the side
    printInvoice(data.id);
    toast.success(trNow("{id} saved", { id: data.id }), {
      action: { label: trNow("Open"), onClick: () => navigate({ to: "/sales/$saleId", params: { saleId: data.id } }) },
    });
    navigate({ to: "/sales" });
  }

  const pending = saleMutation.isPending;

  useEffect(() => {
    const go = (e: Event) => openTrayRef.current((e as CustomEvent<PickCustomerDetail>).detail?.then ?? "pay");
    window.addEventListener("karas:continue-pay", go);
    return () => window.removeEventListener("karas:continue-pay", go);
  }, []);

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button
        variant="secondary"
        disabled={isEmpty}
        onClick={() => openTray("hold")}
        className="h-14 rounded-full px-6 text-[15px] font-semibold hover:bg-foreground/10"
      >
        <Pause className="size-4" strokeWidth={2.2} /> <T>Hold</T>
      </Button>
      <Button
        disabled={isEmpty}
        onClick={() => openTray("pay")}
        className="h-14 flex-1 rounded-full text-lg font-semibold tabular-nums"
      >
        {isEmpty ? tr("Add items") : tr("Pay {amount}", { amount: money(total) })}
      </Button>

      <GlassTray
        open={open}
        onOpenChange={(o) => !pending && setOpen(o)}
        kicker={[isWalkInCustomer(pos.customer) ? tr("Walk-in") : pos.customer.name, pos.vehicle.plateNumber !== "-" ? pos.vehicle.plateNumber : null].filter(Boolean).join(" · ")}
        title={tr(step === "pay" ? "Pay" : "Hold")}
        onBack={step === "hold" ? () => setStep("pay") : undefined}
        stepKey={step}
        className={step === "hold" ? "pointer-coarse:sm:max-w-[760px]!" : undefined}
      >
            {step === "pay" ? (
              <>
                <div className="flex flex-col items-center gap-3 py-2">
                  <span className="text-[13px] text-muted-foreground tabular-nums">
                    {tr(count === 1 ? "{n} item" : "{n} items", { n: count })}
                    {discount > 0 && <> · {tr("{amount} off", { amount: money(discount) })}</>}
                  </span>
                  <span className="text-[56px] font-semibold leading-none tracking-tight tabular-nums">{money(total)}</span>
                  <IssuedDate />
                </div>
                <div className="flex flex-col gap-2">
                  <Button
                    size="lg"
                    disabled={pending}
                    onClick={() => submit(StatusEnum.PAID)}
                    className="h-14 rounded-full bg-success text-base font-semibold text-white hover:bg-success/90"
                  >
                    <T>Paid in full</T>
                  </Button>
                  <Button
                    size="lg"
                    variant="secondary"
                    disabled={pending}
                    onClick={() => goHold()}
                    className="h-12 rounded-full bg-warning-soft font-semibold text-warning hover:bg-warning-soft/80"
                  >
                    <T>Hold · they owe</T>
                  </Button>
                </div>
              </>
            ) : (
              // touch: the number keys sit beside the amounts (the tray widens) so it all fits
              <div className="flex gap-6">
              <div className="flex min-w-0 flex-1 flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <label htmlFor="paid-now" className="text-xs text-muted-foreground">
                    <T>They paid now</T>
                  </label>
                  <div className="flex items-center rounded-2xl bg-muted px-4 h-16 focus-within:ring-2 focus-within:ring-ring">
                    <span className="text-3xl font-semibold text-muted-foreground">$</span>
                    <DepositInput cents={paidAmount} onChange={setPaidAmount} />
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
                        {tr(q.label)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-4 flex items-baseline justify-between">
                  <span className="font-medium"><T>Still owes</T></span>
                  <span className="text-4xl font-semibold tracking-tight tabular-nums text-destructive">
                    {money(owes)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground"><T>Sale date</T></span>
                  <IssuedDate />
                </div>
                <div className="-mt-2 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground"><T>Pay by</T></span>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="secondary" size="sm" className="rounded-full font-semibold tabular-nums">
                        <CalendarClock className="size-4" />
                        {format(dueAt, "EEE d MMM", dateOpts)}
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
                  {[3, 7, 14, 30].map((d) => {
                    const on = startOfDay(dueAt).getTime() === addDays(startOfDay(new Date()), d).getTime();
                    return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDueAt(addDays(startOfDay(new Date()), d))}
                      className={cn(
                        "h-8 rounded-full px-3 text-xs font-medium transition-colors",
                        on ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
                      )}
                    >
                      {d === 7 ? tr("1 week") : d === 14 ? tr("2 weeks") : d === 30 ? tr("1 month") : tr("{n} days", { n: d })}
                    </button>
                    );
                  })}
                </div>

                <Button
                  size="lg"
                  disabled={pending}
                  onClick={() => submit(StatusEnum.HOLD)}
                  className="h-14 rounded-full bg-foreground text-base font-semibold text-background hover:bg-foreground/90 pointer-coarse:hidden"
                >
                  {tr("Hold · owes {amount}", { amount: money(owes) })}
                </Button>
              </div>
                {/* touch: number keys instead of the iPad keyboard; its black key is Hold */}
                <div
                  className="hidden w-[300px] shrink-0 pointer-coarse:block [&>div]:border-0 [&>div]:p-0"
                  onPointerDownCapture={focusDeposit}
                >
                  <Keypad
                    open
                    action={{
                      label: tr("Hold · owes {amount}", { amount: money(owes) }),
                      onPress: () => submit(StatusEnum.HOLD),
                      disabled: pending,
                    }}
                  />
                </div>
              </div>
            )}
      </GlassTray>
    </div>
  );
}


/** When the sale happened. Defaults to now; set it to back-enter a paper receipt. */
function IssuedDate() {
  const { issuedAt, setIssuedAt } = usePosStore();
  const at = issuedAt ?? new Date();
  const isNow = !issuedAt;
  const tr = useTr();
  const lang = useLang((s) => s.lang);
  function setDay(d: Date) {
    const next = new Date(d);
    next.setHours(at.getHours(), at.getMinutes(), 0, 0);
    setIssuedAt(next > new Date() ? new Date() : next);
  }
  function setTime(v: string) {
    const [h, m] = v.split(":").map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return;
    const next = new Date(at);
    next.setHours(h, m, 0, 0);
    setIssuedAt(next > new Date() ? new Date() : next);
  }
  return (
      <div className="flex items-center gap-1">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="secondary"
              size="sm"
              className={cn("rounded-full font-semibold tabular-nums", isNow && "text-muted-foreground")}
            >
              <CalendarClock className="size-4" />
              {isNow ? tr("Today, now") : format(at, "EEE d MMM, h:mm a", lang === "km" ? { locale: dateKm } : undefined)}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-0">
            <Calendar mode="single" selected={at} onSelect={(d) => d && setDay(d)} disabled={{ after: new Date() }} />
            <div className="flex items-center gap-2 border-t p-3">
              <span className="text-xs text-muted-foreground"><T>Time</T></span>
              <Input type="time" value={format(at, "HH:mm")} onChange={(e) => setTime(e.target.value)} className="h-9 w-32" />
            </div>
          </PopoverContent>
        </Popover>
        {!isNow && (
          <button type="button" aria-label={tr("Use now")} title={tr("Use now")} onClick={() => setIssuedAt(null)} className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-foreground/5">
            <X className="size-3.5" />
          </button>
        )}
      </div>
  );
}


/** A key on the tray keypad types into the deposit even after the date was picked. */
function focusDeposit() {
  const box = document.getElementById("paid-now");
  if (!(box instanceof HTMLInputElement) || document.activeElement === box) return;
  box.focus();
  box.setSelectionRange(box.value.length, box.value.length);
}

/** Typed text is kept as-is so "12." and "12.5" can be typed; the store gets cents. */
function DepositInput({ cents, onChange }: { cents: number; onChange: (c: number) => void }) {
  const [text, setText] = useState(cents ? String(cents / 100) : "");
  useEffect(() => {
    setText((cur) => (Math.round(Number(cur || 0) * 100) === cents ? cur : cents ? String(cents / 100) : ""));
  }, [cents]);
  return (
    <input
      id="paid-now"
      inputMode={isTouch() ? "none" : "decimal"}
      autoComplete="off"
      autoFocus
      value={text}
      placeholder="0"
      onChange={(e) => {
        let v = e.target.value.replace(/,/g, ".").replace(/[^0-9.]/g, "");
        const [whole, ...rest] = v.split(".");
        if (rest.length) v = whole + "." + rest.join("").slice(0, 2);
        setText(v);
        const n = Number(v);
        onChange(Number.isFinite(n) ? Math.round(n * 100) : 0);
      }}
      className="w-full bg-transparent pl-1 text-3xl font-semibold tabular-nums outline-none"
    />
  );
}
