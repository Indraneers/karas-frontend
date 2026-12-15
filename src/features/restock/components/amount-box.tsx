import { useState } from "react";
import { cn } from "@/lib/utils";
import { cleanAmount, parseAmount } from "../utils/amount";

interface AmountInputProps {
  /** Marks the box that gets the cursor when its size is picked. */
  id?: string;
  ariaLabel?: string;
  value: number | null;
  decimals: boolean;
  /** How the number reads until someone types in it. */
  format?: (value: number) => string;
  className?: string;
  onChange: (value: number | null) => void;
  onEnter: () => void;
  onEscape?: () => void;
  onBlur?: () => void;
}

/**
 * A number typed by keyboard or by the panel's keypad: on a touch screen the
 * system keyboard stays away (inputMode none).
 */
export function AmountInput({ id, ariaLabel, value, decimals, format = String, className, onChange, onEnter, onEscape = onEnter, onBlur }: AmountInputProps) {
  // Only what is being typed here ("1." on the way to "1.5"), dropped as soon
  // as the amount changes from anywhere else.
  const [typed, setTyped] = useState<{ text: string; value: number | null } | null>(null);
  const text = typed && typed.value === value ? typed.text : value === null ? "" : format(value);

  return (
    <input
      data-amount={id}
      data-decimals={decimals || undefined}
      aria-label={ariaLabel}
      value={text}
      placeholder="0"
      autoComplete="off"
      inputMode={isTouch() ? "none" : decimals ? "decimal" : "numeric"}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const next = cleanAmount(e.target.value, decimals);
        if (next === null) return;
        const n = parseAmount(next);
        setTyped({ text: next, value: n });
        onChange(n);
      }}
      onBlur={() => {
        setTyped(null);
        onBlur?.();
      }}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== "Escape") return;
        e.preventDefault();
        (e.key === "Enter" ? onEnter : onEscape)();
      }}
      className={cn("w-full min-w-0 bg-transparent font-semibold tabular-nums outline-none placeholder:text-muted-foreground/50", className)}
    />
  );
}

/** A number with its unit inside the box. */
export function AmountBox({ label, ...input }: AmountInputProps & { label: string }) {
  return (
    <label className="flex h-12 min-w-0 flex-1 cursor-text items-center gap-2 rounded-xl border border-input px-3.5 focus-within:border-foreground focus-within:ring-2 focus-within:ring-ring/40">
      <AmountInput {...input} className="text-xl" />
      <span className="max-w-[60%] shrink-0 truncate text-[13px] text-muted-foreground">{label}</span>
    </label>
  );
}

export const isTouch = () => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;
