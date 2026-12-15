import { toApiError } from "@/lib/api-error";
import { toastError } from "@/lib/toast";
import { T, useTr, trNow } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { columns } from "./columns";
import { DataTableAutoPagination, DataTablePagination } from "@/components/data-table-pagination";
import { Unit } from "../../types/unit";
import { PaginationDetail } from "@/types/pagination";
import { useState } from "react";
import { ContextOption } from "@/types/context-options";
import { deleteUnit } from "../../api/unit";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { SquarePen } from "lucide-react";
import { DeleteWithConfirmation } from "@/components/delete-with-confirmation";
import { RowSelectionState } from "@tanstack/react-table";
import { UnitFormSheet } from "../unit-form-sheet";

interface UnitTablePage {
  className?: string;
  units: Unit[];
  isLoading?: boolean;
  paginationDetail: PaginationDetail;
}

const deleteFailed = (e: unknown) =>
  toastError(trNow("Not deleted"), trNow(toApiError(e).status === 409 ? "This size has sales or restocks." : "Try again."));

export function UnitTable({
  isLoading,
  className,
  units,
  paginationDetail,
}: UnitTablePage) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [editUnit, setEditUnit] = useState<Unit | null>(null);
  const queryClient = useQueryClient();
  const tr = useTr();
  const mutation = useMutation({
    mutationFn: async (id: string) => deleteUnit(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["units"] }),
    onError: deleteFailed,
  });

  const contextOptions: ContextOption<Unit>[] = [
    {
      key: 1,
      onClick: (unit) => {
        setEditUnit(unit);
      },
      content: (
        <>
          <SquarePen /> <T>Edit</T>
        </>
      ),
    },
    {
      key: 2,
      content: (unit) => (
        <DeleteWithConfirmation
          object={tr("unit")}
          onConfirm={() => mutation.mutate(unit.id || "")}
          isLoading={mutation.isPending}
        />
      ),
    },
  ];
  return (
    <div className={cn([className])}>
      <DataTablePagination
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        paginationDetail={paginationDetail}
        isLoading={isLoading}
        columns={columns}
        data={units}
        contextLabel="Unit Actions"
        contextOptions={contextOptions}
      />
      <UnitFormSheet
        open={!!editUnit}
        onOpenChange={(open) => !open && setEditUnit(null)}
        unitId={editUnit?.id}
        existingImg={editUnit?.img}
      />
    </div>
  );
}

/** A fixed list (low or out of stock): same rows and menus, paged in the browser. */
export function UnitList({ units, isLoading }: { units: Unit[]; isLoading?: boolean }) {
  const [editUnit, setEditUnit] = useState<Unit | null>(null);
  const queryClient = useQueryClient();
  const tr = useTr();
  const mutation = useMutation({
    mutationFn: async (id: string) => deleteUnit(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["units"] }),
    onError: deleteFailed,
  });
  const contextOptions: ContextOption<Unit>[] = [
    {
      key: 1,
      onClick: (unit) => setEditUnit(unit),
      content: (
        <>
          <SquarePen /> <T>Edit</T>
        </>
      ),
    },
    {
      key: 2,
      content: (unit) => (
        <DeleteWithConfirmation object={tr("unit")} onConfirm={() => mutation.mutate(unit.id || "")} isLoading={mutation.isPending} />
      ),
    },
  ];
  return (
    <div>
      <DataTableAutoPagination isLoading={isLoading} columns={columns} data={units} contextOptions={contextOptions} />
      <UnitFormSheet
        open={!!editUnit}
        onOpenChange={(open) => !open && setEditUnit(null)}
        unitId={editUnit?.id}
        existingImg={editUnit?.img}
      />
    </div>
  );
}
