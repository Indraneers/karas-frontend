export const RESTOCK_UNITS_KEY = ["restock-units"];

/** Back to the search box with its text selected, so the next name replaces it. */
export function focusSearch() {
  const box = document.getElementById("restock-search") as HTMLInputElement | null;
  box?.focus();
  box?.select();
}

/** At most one decimal, with a real minus sign. */
export const showNumber = (n: number) => String(Math.round(n * 10) / 10).replace("-", "−");
