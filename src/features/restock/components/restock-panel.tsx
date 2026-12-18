import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/features/currency/utils/currency";
import { packPrice } from "@/features/unit/utils/stock";
import { Unit } from "@/features/unit/types/unit";
import { toApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { T, useTr } from "@/lib/i18n";
import { toastError } from "@/lib/toast";
import { createRestock } from "../api/restock";
import { isBlank, Line, Mode, OutReason, stockAfter, toItems, useRestockDraft } from "../store/restock-draft";
import { StockUpdate } from "../types/stock-update.enum";
import { allowsPart, baseLabel, fromBase, fromPacks, hasBaseBox, sizeLabel, tidy, toBase, toPacks } from "../utils/amount";
import { sharesName } from "../utils/catalog";
import { AmountBox } from "./amount-box";
import { RestockHistory } from "./restock-history";
import { Keypad } from "./keypad";
import { focusSearch, showNumber } from "../utils/ui";

const MODES: { mode: Mode; label: string }[] = [
  { mode: "in", label: "Came in" },
  { mode: "out", label: "Went out" },
  { mode: "count", label: "On shelf" }
];

const REASONS: { reason: OutReason; label: string }[] = [
  { reason: StockUpdate.DEDUCT, label: "Used" },
  { reason: StockUpdate.LOST, label: "Lost or broken" }
];

/** What the black button does. No count: lines are not items (3 bottles is one line). */
const SAVE: Record<Mode, string> = {
  in: "Add to stock",
  out: "Take out of stock",
  count: "Save count"
};

/** Right side: what is happening, the list, and one button. */
export function RestockPanel({ units, className }: { units?: Unit[]; className?: string }) {
  const tr = useTr();
  const queryClient = useQueryClient();
  const { mode, reason, note, lines: all, setMode, setReason, setNote, setLines, requestIds, renewRequestId } = useRestockDraft();
  const lines = all[mode];
  const ready = lines.filter((l) => !isBlank(l, mode));
  const listRef = useRef<HTMLUListElement>(null);
  const [typing, setTyping] = useState(false);
  // Every line has an amount: the keypad's button can save straight away.
  const complete = lines.length > 0 && ready.length === lines.length;

  const save = useMutation({
    mutationFn: async () => {
      await createRestock({ note: note.trim(), requestId: requestIds[mode], items: toItems(ready, mode, reason) });
      return { mode };
    },
    onSuccess: ({ mode }) => {
      setLines(mode, []);
      renewRequestId(mode);
      setNote("");
      setTyping(false);
      toast.success(tr("Stock updated"), { position: "top-center" });
      for (const key of ["restock-units", "restocks", "units", "pos-units", "pos-unit-search"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (e) => {
      // An earlier try did get through, and the list was changed after it.
      if (toApiError(e).status === 409) {
        renewRequestId(mode);
        queryClient.invalidateQueries({ queryKey: ["restocks"] });
        toastError(tr("Already saved before your change"), tr("Check the history, then keep only what is missing."));
        return;
      }
      toastError(tr("Not saved"), tr("Your list is still here. Try again."));
    }
  });

  function submit() {
    const blank = lines.find((l) => isBlank(l, mode));
    if (blank) {
      listRef.current?.querySelector<HTMLInputElement>(`[data-amount="${ blank.unit.id }"]`)?.focus();
      return;
    }
    save.mutate();
  }

  function startOver() {
    const kept = lines;
    setLines(mode, []);
    toast(tr("List cleared"), { position: "top-center", action: { label: tr("Undo"), onClick: () => setLines(mode, kept) } });
  }

  return (
    <aside className={cn("flex min-h-0 flex-col bg-card", className)}>
      <header className="flex h-[58px] shrink-0 items-center justify-between gap-3 px-6 pt-6">
        <h1 className="text-[26px] font-bold leading-none tracking-tight"><T>Restock</T></h1>
        <div className="flex items-center">
          {lines.length > 0 && (
            <button
              type="button"
              onClick={startOver}
              disabled={save.isPending}
              className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <RotateCcw className="size-3.5" /> <T>Start over</T>
            </button>
          )}
          <RestockHistory />
        </div>
      </header>

      <div className="shrink-0 px-6 pt-4">
        <div className="grid h-[52px] grid-cols-3 gap-1 rounded-2xl bg-secondary p-1">
          {MODES.map((m) => (
            <button
              key={m.mode}
              type="button"
              aria-pressed={mode === m.mode}
              disabled={save.isPending}
              onClick={() => setMode(m.mode)}
              className={cn(
                "flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl text-[15px] font-semibold transition-colors",
                mode === m.mode ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              <T>{m.label}</T>
              {mode !== m.mode && all[m.mode].length > 0 && (
                <span className="text-[13px] tabular-nums">{all[m.mode].length}</span>
              )}
            </button>
          ))}
        </div>
        {mode === "out" && (
          <div className="mt-2.5 flex gap-2">
            {REASONS.map((r) => (
              <button
                key={r.reason}
                type="button"
                aria-pressed={reason === r.reason}
                onClick={() => setReason(r.reason)}
                className={cn(
                  "h-11 flex-1 rounded-full border text-sm font-medium",
                  reason === r.reason ? "border-foreground bg-foreground text-background" : "border-input hover:bg-secondary"
                )}
              >
                <T>{r.label}</T>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-2 min-h-0 flex-1 overflow-y-auto px-6">
        {lines.length === 0 ? (
          <div className="grid h-full min-h-[120px] place-items-center text-center text-sm text-muted-foreground">
            <T>{mode === "count" ? "Tap a product, type what is on the shelf." : "Tap a product to add it."}</T>
          </div>
        ) : (
          <ul
            ref={listRef}
            className="divide-y"
            onFocus={() => setTyping(true)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setTyping(false)}
          >
            {lines.map((l) => (
              <LineRow key={l.unit.id} line={l} mode={mode} withPrice={sharesName(l.unit, units ?? [])} now={units?.find((u) => u.id === l.unit.id)?.quantity ?? l.unit.quantity} />
            ))}
          </ul>
        )}
      </div>

      <Keypad
        open={typing && lines.length > 0}
        action={complete ? { label: save.isPending ? <T>Saving…</T> : <T>{SAVE[mode]}</T>, onPress: submit, disabled: save.isPending } : undefined}
      />

      <footer className={cn("shrink-0 border-t px-6 pb-6 pt-4", typing && "pointer-coarse:hidden")}>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={tr(mode === "in" ? "Supplier or note" : "Note")}
          aria-label={tr("Note")}
          className="h-12 w-full rounded-2xl bg-secondary px-4 text-base outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40"
        />
        <button
          type="button"
          onClick={submit}
          disabled={lines.length === 0 || save.isPending}
          className="mt-3 h-14 w-full rounded-full bg-foreground text-base font-semibold text-background transition-transform active:scale-[0.98] disabled:opacity-40"
        >
          {save.isPending ? <T>Saving…</T> : <T>{SAVE[mode]}</T>}
        </button>
      </footer>
    </aside>
  );
}

/** One size. Type packs or litres; each box fills the other. */
function LineRow({ line, mode, now, withPrice }: { line: Line; mode: Mode; now: number; withPrice: boolean }) {
  const tr = useTr();
  const { setRaw, remove } = useRestockDraft();
  const { unit, raw } = line;
  const after = stockAfter(line, mode, now);
  const name = unit.product.name;

  return (
    <li className="flex flex-col gap-2.5 py-3.5 animate-in fade-in slide-in-from-top-1 duration-200">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-[15px] font-semibold leading-snug">{name}</div>
          <div className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
            <span>{sizeLabel(unit)}{withPrice && ` · ${ formatMoney(packPrice(unit)) }`}</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              {showNumber(toPacks(now, unit))}
              <ArrowRight className="size-3" />
              <b className={cn("font-semibold text-foreground", after < 0 && "text-destructive")}>{showNumber(toPacks(after, unit))}</b>
            </span>
          </div>
        </div>
        <button
          type="button"
          aria-label={tr("Remove {item}", { item: name })}
          onClick={() => remove(unit.id)}
          className="-mr-2 -mt-1.5 grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="flex items-center gap-2">
        <AmountBox
          id={unit.id}
          label={tidy(unit.name)}
          value={raw === null ? null : toPacks(raw, unit)}
          decimals={allowsPart(unit)}
          onChange={(n) => setRaw(unit.id, n === null ? null : fromPacks(n, unit))}
          onEnter={focusSearch}
        />
        {hasBaseBox(unit) && (
          <>
            <span className="text-muted-foreground">=</span>
            <AmountBox
              label={baseLabel(unit)}
              value={raw === null ? null : toBase(raw)}
              decimals
              onChange={(n) => setRaw(unit.id, n === null ? null : fromBase(n))}
              onEnter={focusSearch}
            />
          </>
        )}
      </div>
    </li>
  );
}
