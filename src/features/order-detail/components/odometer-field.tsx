import { useEffect, useState } from "react";
import { Gauge } from "lucide-react";
import { usePosStore } from "@/features/pos/store/pos";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { isTouch } from "@/features/restock/components/amount-box";

/**
 * Odometer at the counter. Appears once a vehicle is attached; the reading is
 * stored on the sale (the per-vehicle mileage log). Never blocks: an odd value
 * (lower than last time, or a jump > 20,000 km) just gets a warning.
 */
export function OdometerField({ className, bare }: { className?: string; bare?: boolean }) {
  const t = useT();
  const { vehicle, mileage, setMileage } = usePosStore();
  const last = vehicle?.mileage || 0;
  const [text, setText] = useState(mileage != null ? mileage.toLocaleString() : "");

  // follow the store when the vehicle changes or a sale is loaded
  useEffect(() => {
    setText((cur) => {
      const parsed = cur.replace(/[^\d]/g, "");
      const want = mileage != null ? String(mileage) : "";
      return parsed === want ? cur : mileage != null ? mileage.toLocaleString() : "";
    });
  }, [vehicle?.id, mileage]);

  const n = mileage ?? null;
  const warn =
    n != null && last > 0 && n < last
      ? t("mileage.lower")
      : n != null && last > 0 && n - last > 20000
        ? `+${(n - last).toLocaleString()} km?`
        : null;

  return (
    <label
      className={cn(
        "group flex cursor-text items-center gap-2",
        bare
          ? "h-12 px-3"
          : "h-10 rounded-[10px] border border-input bg-card px-3 focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-ring/40",
        warn && !bare && "border-warning/60",
        className
      )}
    >
      <Gauge className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
      <span className="shrink-0 text-[13px] text-muted-foreground">{t("mileage.now")}</span>
      <span
        className={cn(
          "ml-auto flex min-w-0 items-center gap-1.5",
          bare &&
            "h-8 w-36 rounded-[10px] border border-input bg-card px-2.5 shadow-[inset_0_1px_0_rgba(0,0,0,0.03)] transition-colors hover:border-foreground/30 group-focus-within:border-foreground/40 group-focus-within:ring-2 group-focus-within:ring-ring/40",
          bare && warn && "border-warning/60"
        )}
      >
        <input
          // touch: the cart panel's keypad types here, not the iPad keyboard
          data-amount="km"
          inputMode={isTouch() ? "none" : "numeric"}
          autoComplete="off"
          aria-label={t("mileage.now")}
          className="min-w-0 flex-1 bg-transparent text-right text-[15px] font-semibold text-foreground tabular-nums outline-none placeholder:font-normal placeholder:text-muted-foreground/60"
          placeholder={last ? last.toLocaleString() : "0"}
          value={text}
          onChange={(e) => {
            const digits = e.target.value.replace(/[^\d]/g, "").slice(0, 8);
            setText(digits ? Number(digits).toLocaleString() : "");
            setMileage(digits ? Number(digits) : null);
          }}
        />
        <span className="shrink-0 text-[13px] text-muted-foreground">km</span>
      </span>
      {warn ? (
        <span className="shrink-0 rounded-[5px] bg-warning-soft px-1.5 py-0.5 text-xs font-medium text-warning">{warn}</span>
      ) : last ? (
        <span className="shrink-0 text-xs text-muted-foreground">
          {t("mileage.last")} {last.toLocaleString()}
        </span>
      ) : null}
    </label>
  );
}
