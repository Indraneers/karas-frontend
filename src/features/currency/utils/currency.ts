// we assume it's from xxxx to xx.xx
export function convertRawCurrencyToCurrencyString(currency: number) {
  return currency === undefined ? '' : String(currency / 100);
}

// we assume it's from xxxx to xx.xx
const grouped = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Cents → "1,284.50" (display only; never feed it back into an input). */
export function convertRawCurrencyToDisplayCurrency(currency: number) {
  return currency === undefined || currency === null ? '' : grouped.format(currency / 100);
}

/** Cents → "$1,284.50" / "−$3.00". The one money format for every screen. */
export function formatMoney(cents: number) {
  const c = Math.round(cents);
  return (c < 0 ? "−$" : "$") + convertRawCurrencyToDisplayCurrency(Math.abs(c));
}

export function convertCurrencyStringToRawCurrency(currencyString: string) {
  return Number((Number(currencyString) * 100).toFixed(2));
}