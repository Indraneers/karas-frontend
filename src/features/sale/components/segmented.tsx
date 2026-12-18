import { cn } from "@/lib/utils";

export interface SegmentOption<V extends string> {
  value: V;
  label: React.ReactNode;
}

/**
 * iOS-style segmented control: a soft track with one raised pill for the
 * picked option. Always exactly one option picked, so the state reads at a glance.
 */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
  className,
  size = "md",
  variant = "soft",
  "aria-label": ariaLabel,
}: {
  options: readonly SegmentOption<V>[];
  value: V;
  onChange: (next: V) => void;
  className?: string;
  size?: "sm" | "md";
  /** soft: grey track, raised pill (inside sheets). solid: outlined like inputs, black pill like the POS chips. */
  variant?: "soft" | "solid";
  "aria-label"?: string;
}) {
  const i = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        "relative grid rounded-[10px] p-[3px]",
        variant === "solid" ? "border border-input bg-card p-[3px]" : "bg-foreground/[0.07]",
        className
      )}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {/* the pill slides to the picked option */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-[3px] left-[3px] rounded-[7px] transition-transform duration-300 ease-[cubic-bezier(.3,1.3,.5,1)]",
          variant === "solid"
            ? "bg-foreground"
            : "bg-background shadow-[0_1px_3px_rgba(0,0,0,.12),0_0_0_.5px_rgba(0,0,0,.06)] dark:bg-white/[0.16] dark:shadow-none"
        )}
        style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${i * 100}%)` }}
      />
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            data-on={on || undefined}
            onClick={() => onChange(o.value)}
            className={cn(
              "group relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[7px] px-3 font-medium transition-colors duration-200",
              size === "sm" || variant === "solid" ? "h-8 text-[13px]" : "h-9 text-sm",
              on
                ? variant === "solid" ? "text-background" : "text-foreground"
                : "text-foreground/60 hover:text-foreground"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
