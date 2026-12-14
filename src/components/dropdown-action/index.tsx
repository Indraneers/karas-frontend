import { useState } from "react";
import { DropdownActionItem } from "@/types/context-options";
import { ConfirmDialog, PendingConfirm, RowActionsButton } from "@/components/row-context-menu";

/** Stand-alone ⋮ menu (outside tables). Same items, look and confirm as the right-click menu. */
export function DropdownAction<TData>({
  items,
  value,
}: {
  label?: string;
  items: DropdownActionItem<TData>[];
  value: TData;
}) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  return (
    <>
      <RowActionsButton row={value} options={items} onConfirm={setPending} />
      <ConfirmDialog pending={pending} onClose={() => setPending(null)} />
    </>
  );
}
