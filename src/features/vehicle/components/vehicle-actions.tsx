import { openEditSheet } from "@/features/edit-sheet/store";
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
          <SquarePen /> Edit Vehicle
        </>
      ),
    },
    {
      key: 2,
      content: (vehicle) => (
        <DeleteWithConfirmation
          object="vehicle"
          onConfirm={() => mutation.mutate(vehicle.id || "")}
          isLoading={mutation.isPending}
        />
      ),
    },
  ];

  return (
    <DropdownAction
      label="Vehicle Actions"
      items={dropdownActionItems}
      value={value}
    />
  );
}
