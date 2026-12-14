import { T, trNow } from "@/lib/i18n";
import { Checkbox } from "@/components/ui/checkbox";
import { AppColumnDef } from "@/lib/table";
import { Subcategory } from "../../types/subcategory";
import { deleteSubcategory } from "../../api/subcategory";
import { Badge } from "@/components/ui/badge";
import { SubcategoryActions } from "../subcategory-actions";

export const columns: AppColumnDef<Subcategory>[] = [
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
    header: () => <T>Name</T>,
    cell: ({ row }) => <div className="font-medium">{row.getValue('name')}</div>
  },
  {
    accessorKey: 'category.name',
    header: () => <T>Category</T>,
    cell: ({ row }) => <Badge variant='outline'>{row.original.category.name}</Badge>
  },
  {
    accessorKey: 'productCount',
    size: 125,
    header: () => <div className="min-w-[250px]"><T>Product Count</T></div>
  },
  {
    id: "actions",
    size: 10,
    enableHiding: false,
    cell: ({ row }) => {
      return (
        <SubcategoryActions
          value={row.original}
          handleDelete={deleteSubcategory}
        />
      );
    }
  }
];