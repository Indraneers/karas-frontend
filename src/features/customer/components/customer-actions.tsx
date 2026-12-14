import { openEditSheet } from "@/features/edit-sheet/store";
import { T, useTr } from "@/lib/i18n";
import { DropdownAction } from "@/components/dropdown-action";
import { useQueryClient, useMutation } from "@tanstack/react-query";

import { SquarePen } from "lucide-react";
import { CustomerDto } from "../types/customer.dto";
import { Customer } from "../types/customer";
import { DropdownActionItem } from "@/types/context-options";
import { DeleteWithConfirmation } from "@/components/delete-with-confirmation";

interface CustomerActionsProps {
  value: Customer;
  handleDelete: (id: string) => Promise<CustomerDto>;
}

export function CustomerActions({ value, handleDelete }: CustomerActionsProps) {
  const queryClient = useQueryClient();
  const tr = useTr();
  const mutation = useMutation({
    mutationFn: async (id: string) => handleDelete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customers"] }),
  });

  const dropdownActionItems: DropdownActionItem<Customer>[] = [
    {
      key: 1,
      onClick: (customer) => {
        openEditSheet({ kind: "customer", id: customer.id });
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
          object={tr("customer")}
          onConfirm={() => mutation.mutate(vehicle.id || "")}
          isLoading={mutation.isPending}
        />
      ),
    },
  ];

  return (
    <DropdownAction
      label={tr("Customer Actions")}
      items={dropdownActionItems}
      value={value}
    />
  );
}
