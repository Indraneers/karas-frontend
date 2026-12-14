import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";

// assume we want xxxx to xx.xx
export function Currency({ amount } : { amount: number }) {
  return <>{amount < 0 ? "−" : ""}${convertRawCurrencyToDisplayCurrency(Math.abs(amount))}</>;
}