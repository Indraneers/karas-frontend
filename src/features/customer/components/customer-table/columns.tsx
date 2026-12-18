import { AppColumnDef } from "@/lib/table";
import { T } from "@/lib/i18n";
import { Customer } from "../../types/customer";
import { Checkbox } from "@/components/ui/checkbox";
import { CustomerActions } from "../customer-actions";
import { deleteCustomer } from "../../api/customer";
import { PhoneLink } from "../phone-link";
import { OwedBadge } from "../owed-badge";

export const columns: AppColumnDef<Customer>[] = [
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
    accessorKey: 'name',
    header: () => <T>Name</T>,
    cell: ({ row }) => {
      const name = row.original.name ?? '';
      const initials = name.split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
      return (
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-xs font-semibold text-background">{initials || '?'}</span>
          <span className="text-sm font-semibold">{name}</span>
        </div>
      );
    }
  },
  {
    accessorKey: 'contact',
    header: () => <T>Phone</T>,
    cell: ({ row }) => <PhoneLink phone={row.original.contact} className="text-sm" />
  },
  {
    id: 'owed',
    header: () => <T>Owes</T>,
    cell: ({ row }) => <OwedBadge cents={row.original.owed} />
  },
  {
    accessorKey: 'address',
    header: () => <T>Address</T>,
    cell: ({ row }) => <span className="block max-w-[420px] truncate text-sm text-muted-foreground">{row.original.address || '—'}</span>
  },
  {
    id: 'actions',
    size: 10,
    cell: ({ row }) => <CustomerActions value={row.original} handleDelete={deleteCustomer} />
  }
];