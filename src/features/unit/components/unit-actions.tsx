import { T, useTr } from "@/lib/i18n";
import { DropdownAction } from "@/components/dropdown-action";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { SquarePen } from "lucide-react";
import { useState } from "react";
import { toApiError } from "@/lib/api-error";
import { toastError } from "@/lib/toast";
import { UnitResponseDto } from "../types/unit.dto";
import { Unit } from "../types/unit";
import { DropdownActionItem } from "@/types/context-options";
import { DeleteWithConfirmation } from "@/components/delete-with-confirmation";
import { UnitFormSheet } from "./unit-form-sheet";

interface UnitActionsProps {
  value: Unit;
  handleDelete: (id: string) => Promise<UnitResponseDto>;
}

export function UnitActions({ value, handleDelete }: UnitActionsProps) {
  const queryClient = useQueryClient();
  const tr = useTr();
  const [editOpen, setEditOpen] = useState(false);
  const mutation = useMutation({
    mutationFn: async (id: string) => handleDelete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["units"] }),
    onError: (e) =>
      toastError(tr("Not deleted"), toApiError(e).status === 409 ? tr("This size has sales or restocks.") : tr("Try again.")),
  });

  const dropdownActionItems: DropdownActionItem<Unit>[] = [
    {
      key: 1,
      onClick: () => {
        setEditOpen(true);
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
    <>
      <DropdownAction
        label="Unit Actions"
        items={dropdownActionItems}
        value={value}
      />
      <UnitFormSheet
        open={editOpen}
        onOpenChange={setEditOpen}
        unitId={value.id}
        existingImg={value.img}
      />
    </>
  );
}
