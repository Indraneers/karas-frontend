// klube deployment: same backend, but a locked-down view. It hides record ids,
// the invoice number and the audit log from the screen. The backend still records
// every change; only what staff and viewers SEE here changes.
// Set VITE_VIEW_MODE=klube for the klube build; anything else is the full app.
export type ViewMode = "full" | "klube";

export const VIEW_MODE: ViewMode =
  import.meta.env.VITE_VIEW_MODE === "klube" ? "klube" : "full";

export const isKlube = VIEW_MODE === "klube";

/** Record ids, the invoice number and the audit log are shown only in the full app. */
export const showIds = !isKlube;
export const showAudit = !isKlube;

/** The klube build is a partner demo: it shows only a slice of the sales. */
export const isDemo = isKlube;

// Show every 5th SALE, keyed off the sale's own id (GR-00000123 -> 123), so the
// slice is fixed forever and never reshuffles as data changes. A demo only; the
// shown sales are 1 in 5, which is why klube carries a visible "sample data" label.
export const DEMO_SAMPLE_STEP = 5;

function saleIdNumber(formattedId: string): number | null {
  const m = /(\d+)\s*$/.exec(formattedId);
  return m ? parseInt(m[1], 10) : null;
}

export function demoSampleSales<T extends { id: string }>(rows: T[]): T[] {
  if (!isDemo) return rows;
  const created = new Set(createdSaleIds());
  return rows.filter((r) => {
    if (created.has(r.id)) return true;
    const n = saleIdNumber(r.id);
    return n !== null && n % DEMO_SAMPLE_STEP === 0;
  });
}

// In the klube demo, a sale the user creates on this link should always appear,
// even when its id is not a multiple of 5. klube remembers the ids it created
// (in this browser) and always shows them, on top of the every-5th slice.
// No id is changed; this is purely what klube chooses to display.
const CREATED_SALES_KEY = "klube.createdSaleIds";

export function rememberCreatedSale(id: string | undefined): void {
  if (!isDemo || !id || typeof localStorage === "undefined") return;
  try {
    const ids = new Set(createdSaleIds());
    ids.add(id);
    localStorage.setItem(CREATED_SALES_KEY, JSON.stringify([...ids]));
  } catch {
    // ignore storage errors; the sale is still saved on the backend
  }
}

function createdSaleIds(): string[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(CREATED_SALES_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}
