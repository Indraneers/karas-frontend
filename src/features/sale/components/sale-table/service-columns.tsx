import { AppColumnDef } from "@/lib/table";
import { T } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Currency } from "@/components/currency";
import { calculateServiceItemTotalCost } from "../../utils/sale";
import { MaintenanceService } from "@/features/maintenance/types/maintenance-service";

export const serviceColumns: AppColumnDef<MaintenanceService>[] = [
  {
    accessorKey: 'id',
    header: () => <div className="font-semibold"> <T>Item ID</T></div>,
    cell: ({ row }) => (
      <div className="font-semibold">
        # {row.original.id?.slice(0,4)}
      </div>
    )
  },
  {
    accessorKey: 'type',
    header: () => <T>Item Type</T>,
    cell: () => (
      <Badge variant='info-blue'>
            <T>Service</T>
      </Badge>
    )
  },
  {
    id: 'name',
    header: () => <T>Item Name</T>,
    cell: ({ row }) => (
      <>
        {
          <div>
            {row.original.service.name}
            {' '}
            ({ row.original.service.name })
          </div>
        }
      </>
    )
  },
  {
    accessorKey: 'price',
    header: () => <T>Price ($)</T>,
    cell: ({ row }) => (
      <div className="text-success">
        <Currency amount={row.original.price} />
      </div>
    )
  },
  {
    accessorKey: 'discount',
    header: () => <T>Discount ($)</T>,
    cell: ({ row }) => (
      <div className="text-primary">
        <Currency amount={row.original.discount} />
      </div>
    )
  },
  {
    accessorKey: 'quantity',
    header: () => <T>Quantity</T>
  },
  {
    accessorKey: 'Total',
    header: () => <T>Total ($)</T>,
    cell: ({ row }) => (
      <div className="font-medium text-success">
        <Currency amount={
          calculateServiceItemTotalCost(
            row.original.price,
            row.original.discount
          )
        } />
      </div>
    )
  }
];