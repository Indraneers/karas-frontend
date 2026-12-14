import { PaymentType } from "../types/sale";
import { cn } from "@/lib/utils";

export function PaymentTypeBadge({ paymentType, className }: { paymentType: PaymentType; className?: string }) {
  return (
    <span className={cn("text-sm text-muted-foreground", className)}>
      {paymentType === PaymentType.BANK ? "Bank" : "Cash"}
    </span>
  );
}
