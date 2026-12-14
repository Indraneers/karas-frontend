import { StatusEnum } from "../types/sale";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";

/** Square 5px tag, no dot, no icon (design language: "too ai" otherwise). */
export function StatusBadge({ status, owes, className }: { status: StatusEnum; owes?: string; className?: string }) {
  const t = useT();
  const held = status === StatusEnum.HOLD;
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-[5px] px-2 text-xs font-medium whitespace-nowrap",
        held ? "bg-warning-soft text-warning" : "bg-success-soft text-success",
        held && owes && "bg-danger-soft text-destructive",
        className
      )}
    >
      {held ? (owes ? `${t("sale.owes")} ${owes}` : t("sale.held")) : t("sale.paid")}
    </span>
  );
}
