import { openEditSheet } from "@/features/edit-sheet/store";
import { T, useTr } from "@/lib/i18n";
import { VehicleDto } from "../types/vehicle.dto";
import { DropdownAction } from "@/components/dropdown-action";
import { useQueryClient, useMutation } from "@tanstack/react-query";

import { SquarePen } from "lucide-react";
import { Vehicle } from "../types/vehicle";
import { DropdownActionItem } from "@/types/context-options";
import { DeleteWithConfirmation } from "@/components/delete-with-confirmation";

interface VehicleActionsProps {
  value: Vehicle;
  handleDelete: (id: string) => Promise<VehicleDto>;
}

export function VehicleActions({ value, handleDelete }: VehicleActionsProps) {
  const queryClient = useQueryClient();
  const tr = useTr();
  const mutation = useMutation({
    mutationFn: async (id: string) => handleDelete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["vehicles"] }),
  });

  const dropdownActionItems: DropdownActionItem<Vehicle>[] = [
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
    <DropdownAction
      label={tr("Vehicle Actions")}
      items={dropdownActionItems}
      value={value}
    />
  );
}
