import { formatMoney } from "@/features/currency/utils/currency";
import { cn } from "@/lib/utils";
import { useTr } from "@/lib/i18n";

/** Red square tag "Owes $144.50"; a quiet dash when nothing is owed. */
export function OwedBadge({ cents, className }: { cents?: number | null; className?: string }) {
  const tr = useTr();
  if (!cents || cents <= 0) return <span className="text-sm text-muted-foreground">—</span>;
  return (
    <span className={cn("inline-flex h-6 items-center whitespace-nowrap rounded-[5px] bg-danger-soft px-2 text-xs font-medium tabular-nums text-destructive", className)}>
      {tr("Owes {amount}", { amount: formatMoney(cents) })}
    </span>
  );
}
