import { T, useTr } from "@/lib/i18n";
import { openEditSheet } from "@/features/edit-sheet/store";
import { ServiceDto } from "../types/service.dto";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DropdownAction } from "@/components/dropdown-action";
import { SquarePen } from "lucide-react";
import { Service } from "../types/service";
import { DropdownActionItem } from "@/types/context-options";
import { DeleteWithConfirmation } from "@/components/delete-with-confirmation";

interface ServiceActionsProps {
  value: Service;
  handleDelete: (id: string) => Promise<ServiceDto>;
}

export function ServiceActions({ value, handleDelete }: ServiceActionsProps) {
  const queryClient = useQueryClient();
  const tr = useTr();
  const mutation = useMutation({
    mutationFn: async (id: string) => handleDelete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });

  const dropdownActionItems: DropdownActionItem<Service>[] = [
    {
      key: 1,
      onClick: (service) => {
        openEditSheet({ kind: "service", id: service.id });
      },
      content: (
        <>
          <SquarePen /> <T>Edit</T>
        </>
      ),
    },
    {
      key: 2,
      content: (service) => (
        <DeleteWithConfirmation
          object={tr("service")}
          onConfirm={() => mutation.mutate(service.id || "")}
          isLoading={mutation.isPending}
        />
      ),
    },
  ];

  return (
    <DropdownAction
      label="Service Actions"
      items={dropdownActionItems}
      value={value}
    />
  );
}
