import { cn } from "@/lib/utils";
import { columns } from "./columns";
import { DataTablePagination } from "@/components/data-table-pagination";
import { Unit } from "../../types/unit";
import { PaginationDetail } from "@/types/pagination";
import { useState } from "react";
import { ContextOption } from "@/types/context-options";
import { deleteUnit } from "../../api/unit";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { SquarePen } from "lucide-react";
import { DeleteWithConfirmation } from "@/components/delete-with-confirmation";
import { RowSelectionState } from "@tanstack/react-table";

interface UnitTablePage {
  className?: string;
  units: Unit[];
  isLoading?: boolean;
  paginationDetail: PaginationDetail;
}

export function UnitTable({
  isLoading,
  className,
  units,
  paginationDetail,
}: UnitTablePage) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: async (id: string) => deleteUnit(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["units"] }),
  });

  const contextOptions: ContextOption<Unit>[] = [
    {
      key: 1,
      onClick: (unit) => {
        navigate({ to: `/inventory/units/edit/` + unit.id });
      },
      content: (
        <>
          <SquarePen /> Edit Unit
        </>
      ),
    },
    {
      key: 2,
      content: (unit) => (
        <DeleteWithConfirmation
          object="unit"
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
    </div>
  );
}
