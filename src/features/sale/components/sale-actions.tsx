import { useDeleteSale } from "../hooks/use-delete-sale";
import { SaleResponseDto } from "../types/sale.dto";
import { T, useTr } from "@/lib/i18n";
import { BadgeDollarSign, SquarePen, Printer } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { paySale } from "../api/sale";
import { onClickUrl } from "@/lib/link";
import { DropdownAction } from "@/components/dropdown-action";
import { Sale } from "../types/sale";
import { DropdownActionItem } from "@/types/context-options";
import { DeleteWithConfirmation } from "@/components/delete-with-confirmation";

interface SaleActionsProps {
  value: Sale;
  /** @deprecated delete goes through useDeleteSale (soft, with undo) */
  handleDelete?: (d: string) => Promise<SaleResponseDto>;
}

export function SaleActions({ value }: SaleActionsProps) {
  const queryClient = useQueryClient();
  const payMutation = useMutation({
    mutationFn: async (id: string) => paySale(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sales"] }),
  });
  const deleteMutation = useDeleteSale();

  const navigate = useNavigate();
  const tr = useTr();

  const dropdownItems: DropdownActionItem<Sale>[] = [
    {
      key: 1,
      onClick: (sale) => {
        payMutation.mutate(sale.id || "");
      },
      content: (
        <>
          <BadgeDollarSign /> <T>Set Paid</T>
        </>
      ),
    },
    {
      key: 2,
      onClick: (sale) => {
        onClickUrl("/invoice/" + sale.id + "?print=true")();
      },
      content: (
        <>
          <Printer /> <T>Print</T>
        </>
      ),
    },
    {
      key: 3,
      onClick: (sale) => {
        navigate({ to: "/sales/edit/" + sale.id });
      },
      content: (
        <>
          <SquarePen /> <T>Edit</T>
        </>
      ),
    },
    {
      key: 4,
      content: (sale) => (
        <DeleteWithConfirmation
          object={tr("sale")}
          description={tr("Its stock goes back on the shelf. You can restore it from Deleted, under the same number.")}
          onConfirm={() => deleteMutation.mutate(sale.id || "")}
          isLoading={deleteMutation.isPending}
        />
      ),
    },
  ];

  return (
    <DropdownAction label={tr("Sales Action")} items={dropdownItems} value={value} />
  );
}
