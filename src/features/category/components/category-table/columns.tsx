import { T, trNow } from "@/lib/i18n";
import { Checkbox } from "@/components/ui/checkbox";
import { AppColumnDef } from "@/lib/table";
import { Category } from "@/features/category/types/category";
import { deleteCategory } from "../../api/category";
import { CategoryActions } from "../category-actions";

export const columns: AppColumnDef<Category>[] = [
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
    header: () => <T>Category</T>,
    cell: ({ row }) => <div className="font-medium">{row.getValue('name')}</div>
  },
  {
    accessorKey: 'subcategoryCount',
    size: 125,
    header: () => <div className="min-w-[250px]"><T>Subcategory Count</T></div>
  },
  {
    id: "actions",
    size: 10,
    enableHiding: false,
    cell: ({ row }) => {
      const category = row.original;
      return (
        <CategoryActions
          value={category}
          handleDelete={deleteCategory}
        />
      );
    }
  }
];