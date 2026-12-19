import { DataTablePagination } from "@/components/data-table-pagination";
import { T, trNow, useTr } from "@/lib/i18n";
import { columns } from "./columns";
import { getSales, paySale } from "../../api/sale";
import { useDeleteSale } from "../../hooks/use-delete-sale";
import { DeletedSales } from "../deleted-sales";
import { convertSaleResponseDtoToSale } from "../../utils/sale";
import { cn } from "@/lib/utils";
import { useNavigate } from "@tanstack/react-router";
import { Sale } from "../../types/sale";
import { PageLoading } from "@/components/page-loading";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ContextOption } from "@/types/context-options";
import { onClickUrl } from "@/lib/link";
import { ArrowUpRight, Copy } from "lucide-react";
import { toast } from "sonner";
import { StatusEnum } from "../../types/sale";
import { BadgeDollarSign, Printer, SquarePen } from "lucide-react";
import { useSearchPagination } from "@/hooks/use-search-pagination";
import { DeleteWithConfirmation } from "@/components/delete-with-confirmation";
import { RowSelectionState } from "@tanstack/react-table";

export function SalesTable({
  className,
  queryKey = ["sales"],
}: {
  className?: string;
  queryKey: string[];
}) {
  const { isLoading, isUpdating, data, paginationDetail } = useSearchPagination({
    key: queryKey,
    getEntity: getSales,
  });
  const navigate = useNavigate();
  const tr = useTr();

  const sales = data
    ? data.content.map((s) => convertSaleResponseDtoToSale(s))
    : [];

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const queryClient = useQueryClient();
  const payMutation = useMutation({
    mutationFn: async (id: string) => paySale(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sales"] }),
  });
  const deleteMutation = useDeleteSale();

  const contextOptions: ContextOption<Sale>[] = [
    {
      key: 0,
      onClick: (sale) => navigate({ to: "/sales/" + sale.id }),
      content: (
        <>
          <ArrowUpRight /> <T>Open</T>
        </>
      ),
    },
    {
      key: 1,
      hidden: (sale) => sale.status !== StatusEnum.HOLD,
      onClick: (sale) => {
        payMutation.mutate(sale.id || "");
      },
      confirm: { title: tr("Mark as paid in full?"), description: tr("Use this when they've settled what they owe."), action: tr("Mark paid") },
      content: (
        <>
          <BadgeDollarSign /> <T>Mark paid in full</T>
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
      key: 5,
      onClick: (sale) => {
        void navigator.clipboard?.writeText(String(sale.id));
        toast.success(trNow("Copied {id}", { id: String(sale.id) }));
      },
      content: (
        <>
          <Copy /> <T>Copy invoice number</T>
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
    <div className={cn("transition-opacity duration-150", isUpdating && "opacity-60", className)}>
      {isLoading && <PageLoading />}
      {!isLoading && (
        <DataTablePagination
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          onRowClick={(data: Sale) => navigate({ to: "/sales/" + data.id })}
          columns={columns}
          data={sales}
          paginationDetail={paginationDetail}
          contextOptions={contextOptions}
          footerExtra={<DeletedSales />}
        />
      )}
    </div>
  );
}
