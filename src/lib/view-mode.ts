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

/** The klube build is a partner demo: it shows only a slice of real customers. */
export const isDemo = isKlube;

// Every 5th row, by the order the backend already returns, so the slice is the
// same on every visit. A demo only; totals and counts will not reconcile with
// the full books, which is why the demo carries a visible "sample data" label.
export const DEMO_SAMPLE_STEP = 5;
export function demoSample<T>(rows: T[]): T[] {
  if (!isDemo) return rows;
  return rows.filter((_, i) => i % DEMO_SAMPLE_STEP === 0);
}
