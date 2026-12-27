import { isDemo } from "@/lib/view-mode";

// A fixed, non-dismissable notice so no partner mistakes this demo for the full
// business records. Shown on every page of the klube build.
export function DemoBanner() {
  if (!isDemo) return null;
  return (
    <div className="bg-amber-100 px-4 py-1.5 border-amber-300 border-b font-medium text-amber-900 text-sm text-center">
      Demo — sample data. Not the complete business records.
    </div>
  );
}
