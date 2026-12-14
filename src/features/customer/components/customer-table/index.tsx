import { openEditSheet } from "@/features/edit-sheet/store";
import { T, useTr } from "@/lib/i18n";
import { DataTablePagination } from "@/components/data-table-pagination";
import { columns } from "./columns";
import { convertCustomerDtoToCustomer } from "../../utils/customer";
import { CustomerDto } from "../../types/customer.dto";
import { PaginationDetail } from "@/types/pagination";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Customer } from "../../types/customer";
import { ContextOption } from "@/types/context-options";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { SquarePen, ArrowUpRight } from "lucide-react";
import { deleteCustomer } from "../../api/customer";
import { DeleteWithConfirmation } from "@/components/delete-with-confirmation";
import { RowSelectionState } from "@tanstack/react-table";

export function CustomerTable({
  className,
  data,
  paginationDetail,
}: {
  className?: string;
  data: CustomerDto[];
  paginationDetail: PaginationDetail;
}) {
  const navigate = useNavigate();
  const tr = useTr();
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (id: string) => deleteCustomer(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customers"] }),
  });

  const contextOptions: ContextOption<Customer>[] = [
    {
      key: "open",
      onClick: (r) => r.id && navigate({ to: "/customers/$customerId", params: { customerId: r.id } }),
      content: (
        <>
          <ArrowUpRight /> <T>Open</T>
        </>
      ),
    },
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
    <div className={className}>
      <DataTablePagination
        data={data.map((c) => convertCustomerDtoToCustomer(c))}
        onRowClick={(data: Customer) =>
          navigate({ to: "/customers/" + data.id })
        }
        columns={columns}
        paginationDetail={paginationDetail}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        contextLabel={tr("Customer Actions")}
        contextOptions={contextOptions}
      />
    </div>
  );
}
