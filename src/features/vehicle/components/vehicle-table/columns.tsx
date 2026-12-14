import { AppColumnDef } from "@/lib/table";
import { T } from "@/lib/i18n";
import { Vehicle } from "../../types/vehicle";
import { Checkbox } from "@/components/ui/checkbox";
import { VehicleActions } from "../vehicle-actions";
import { deleteVehicle } from "../../api/vehicle";
import { getVehicleIcon, vehicleTypeList } from "../../utils/vehicle";


export const columns: AppColumnDef<Vehicle>[] = [
  {
    id: 'select',
    size: 50,
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableHiding: false
  },
  {
    accessorKey: 'plateNumber',
    header: () => <T>Plate</T>,
    cell: ({ row }) => {
      const v = row.original;
      const plate = v.plateNumber && v.plateNumber !== '-' ? v.plateNumber : null;
      return (
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary [&_svg]:size-5">{getVehicleIcon(v.vehicleType)}</span>
          <span className={plate ? "font-mono text-sm font-semibold" : "text-sm text-muted-foreground"}>{plate ?? <T>No plate</T>}</span>
        </div>
      );
    }
  },
  {
    accessorKey: 'makeAndModel',
    header: () => <T>Make and model</T>,
    cell: ({ row }) => <span className="text-sm">{row.original.makeAndModel && row.original.makeAndModel !== '-' ? row.original.makeAndModel : '—'}</span>
  },
  {
    accessorKey: 'Vehicle Type',
    header: () => <T>Type</T>,
    cell: ({ row }) => {
      const vehicleType = vehicleTypeList.find(t => t.value === row.original.vehicleType);
      return <span className="text-sm text-muted-foreground"><T>{vehicleType?.content ?? 'Other'}</T></span>;
    }
  },
  {
    accessorKey: 'mileage',
    header: () => <div className="text-right"><T>Odometer</T></div>,
    cell: ({ row }) => <div className="text-right text-sm tabular-nums">{row.original.mileage ? row.original.mileage.toLocaleString() + ' km' : '—'}</div>
  },
  {
    accessorKey: 'vinNo',
    header: () => <T>VIN</T>,
    cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.original.vinNo && row.original.vinNo !== '-' ? row.original.vinNo : '—'}</span>
  },
  {
    accessorKey: 'customer.name',
    header: () => <T>Owner</T>,
    cell: ({ row }) => (
      <span className="text-sm">{row.original.customer?.name ?? '—'}</span>
    )
  },
  {
    id: 'actions',
    size: 10,
    cell: ({ row }) => <VehicleActions value={row.original} handleDelete={deleteVehicle} />
  }
];