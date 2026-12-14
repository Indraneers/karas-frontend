import { T, trNow } from "@/lib/i18n";
import { AppColumnDef } from "@/lib/table";
import { Service } from "../../types/service";
import { Checkbox } from '@/components/ui/checkbox';
import { ServiceActions } from "../service-actions";
import { deleteAutoService } from "../../api/auto-services";
import { Currency } from "@/components/currency";

export const columns: AppColumnDef<Service>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label={trNow("Select all")}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label={trNow("Select row")}
      />
    ),
    enableHiding: false
  },
  {
    accessorKey: 'name',
    header: () => <T>Service</T>,
    size: 100
  },
  {
    accessorKey: 'price',
    header: () => <T>Price</T>,
    cell: ({ row }) => <Currency amount={row.original.price} />,
    size: 500
  },
  {
    id: 'actions',
    size: 10,
    cell: ({ row }) => <ServiceActions value={row.original} handleDelete={deleteAutoService} />
  }
];