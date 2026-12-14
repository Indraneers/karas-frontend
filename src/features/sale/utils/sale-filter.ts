import { PaymentType, StatusEnum } from "../types/sale";
import { SaleFilter } from "../types/sale-filter";

function parseDate(value: unknown): Date | undefined {
  const parsed = Date.parse(value as string);
  return isNaN(parsed) ? undefined : new Date(parsed);
}

export function parseSaleFilterSearch(search: Record<string, unknown>): SaleFilter {
  return {
    createdAtFrom: parseDate(search.createdAtFrom),
    createdAtTo: parseDate(search.createdAtTo),
    customerId: (search.customerId as string) || undefined,
    vehicleId: (search.vehicleId as string) || undefined,
    userId: (search.userId as string) || undefined,
    paymentType: (search.paymentType as PaymentType) || undefined,
    status: (search.status as StatusEnum) || undefined,
    page: (search.page as number) || 0,
    q: (search.q as string) || undefined,
  };
}
