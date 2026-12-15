import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Unit } from "@/features/unit/types/unit";
import { useRestockDraft } from "../store/restock-draft";
import { loadUnits } from "../utils/catalog";
import { RESTOCK_UNITS_KEY } from "../utils/ui";
import { RestockCatalog } from "./restock-catalog";
import { RestockPanel } from "./restock-panel";

/**
 * Same shape as New sale, so there is nothing new to learn: products on the
 * left, the list on the right, one black button.
 *
 * From paper on a computer: type a name, Enter, type the amount, Enter, and
 * the cursor is back in the search box for the next row.
 */
export function RestockScreen() {
  const units = useQuery({ queryKey: RESTOCK_UNITS_KEY, queryFn: loadUnits });
  const { tap, open } = useRestockDraft();
  // A new object every time, so picking the same size twice focuses it again.
  const [picked, setPicked] = useState<{ id: string } | null>(null);

  useEffect(() => {
    if (!picked) return;
    const box = document.querySelector<HTMLInputElement>(`[data-amount="${ picked.id }"]`);
    box?.focus({ preventScroll: true });
    box?.select();
    box?.closest("li")?.scrollIntoView({ block: "nearest" });
  }, [picked]);

  const pick = (unit: Unit, by: "tap" | "key") => {
    (by === "tap" ? tap : open)(unit);
    setPicked({ id: unit.id });
  };

  return (
    <div className="-mx-4 -mt-4 lg:-mx-6 lg:-mt-6 grid h-[calc(100%+1rem)] lg:h-[calc(100%+1.5rem)] min-h-0 grid-cols-1 md:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
      <RestockCatalog className="min-h-0 px-4 pt-4 lg:px-6 lg:pt-6" query={units} onPick={pick} />
      <RestockPanel className="min-h-0 border-l" units={units.data} />
    </div>
  );
}
