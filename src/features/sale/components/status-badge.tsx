import { StatusEnum } from "../types/sale";
import { cn } from "@/lib/utils";

/** Square 5px tag, no dot, no icon (design language: "too ai" otherwise). */
export function StatusBadge({ status, owes, className }: { status: StatusEnum; owes?: string; className?: string }) {
  const held = status === StatusEnum.HOLD;
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-[5px] px-2 text-xs font-medium whitespace-nowrap",
        held ? "bg-[#FBEFD6] text-[#8A5A00]" : "bg-[#E3F1E6] text-[#1F6B3A]",
        held && owes && "bg-[#FBE4DF] text-destructive",
        className
      )}
    >
      {held ? (owes ? `Owes ${owes}` : "Held") : "Paid"}
    </span>
  );
}
