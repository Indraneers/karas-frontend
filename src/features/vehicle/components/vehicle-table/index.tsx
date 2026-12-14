import { openEditSheet } from "@/features/edit-sheet/store";
import { T, useTr } from "@/lib/i18n";
import { DataTablePagination } from "@/components/data-table-pagination";
import { columns } from "./columns";
import { convertVehicleDtoToVehicle } from "../../utils/vehicle";
import { VehicleDto } from "../../types/vehicle.dto";
import { PaginationDetail } from "@/types/pagination";
import { useState } from "react";
import { ContextOption } from "@/types/context-options";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { SquarePen, ArrowUpRight } from "lucide-react";
import { Vehicle } from "../../types/vehicle";
import { deleteVehicle } from "../../api/vehicle";
import { DeleteWithConfirmation } from "@/components/delete-with-confirmation";
import { RowSelectionState } from "@tanstack/react-table";

interface VehicleTableProps {
  className?: string;
  data: VehicleDto[];
  paginationDetail: PaginationDetail;
}

export function VehicleTable({
  className,
  data,
  paginationDetail,
}: VehicleTableProps) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const tr = useTr();
  const mutation = useMutation({
    mutationFn: async (id: string) => deleteVehicle(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["vehicles"] }),
  });

  const contextOptions: ContextOption<Vehicle>[] = [
    {
      key: "open",
      onClick: (r) => r.id && navigate({ to: "/vehicles/$vehicleId", params: { vehicleId: r.id } }),
      content: (
        <>
          <ArrowUpRight /> <T>Open</T>
        </>
      ),
    },
    {
      key: 1,
      onClick: (vehicle) => {
        openEditSheet({ kind: "vehicle", id: vehicle.id });
      },
      content: (
        <>
          <SquarePen /> <T>Edit</T>
        </>
      ),
    },
    {
      key: 2,
      content: (vehicle) => (
        <DeleteWithConfirmation
          object={tr("vehicle")}
          onConfirm={() => mutation.mutate(vehicle.id || "")}
          isLoading={mutation.isPending}
        />
      ),
    },
  ];
  return (
    <div className={className}>
      <DataTablePagination
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        paginationDetail={paginationDetail}
        data={data.map((v) => convertVehicleDtoToVehicle(v))}
        onRowClick={(v) => navigate({ to: "/vehicles/$vehicleId", params: { vehicleId: v.id! } })}
        columns={columns}
        contextLabel={tr("Vehicle Actions")}
        contextOptions={contextOptions}
      />
    </div>
  );
}
