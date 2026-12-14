import { PaymentType } from "../types/sale";
import { T } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function PaymentTypeBadge({ paymentType, className }: { paymentType: PaymentType; className?: string }) {
  return (
    <span className={cn("text-sm text-muted-foreground", className)}>
      <T>{paymentType === PaymentType.BANK ? "Bank" : "Cash"}</T>
    </span>
  );
}
