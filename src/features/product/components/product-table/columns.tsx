import { T, trNow } from "@/lib/i18n";
import { Checkbox } from "@/components/ui/checkbox";
import { AppColumnDef } from "@/lib/table";

import { Product } from "@/features/product/types/product";
import { deleteProduct } from "../../api/product";
import { Badge } from "@/components/ui/badge";
import { ProductTypeBadge } from "../product-type-badge";
import { ProductActions } from "../product-actions";

export const columns: AppColumnDef<Product>[] = [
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
    header: () => <T>Product</T>,
    cell: ({ row }) => <div className="font-medium">{row.getValue('name')}</div>
  },
  {
    accessorKey: 'identifier',
    header: () => <T>Identifier</T>
  },
  {
    accessorKey: 'subcategory.name',
    header: () => <T>Category</T>,
    cell: ({ row }) => (
      <Badge variant='outline'>
        {row.original.subcategory.name}
      </Badge>
    )
  },
  {
    accessorKey: 'variable',
    header: () => <T>Type</T>,
    cell: ({ row }) => (
      <ProductTypeBadge variable={row.original.variable} />
    )
  },
  {
    accessorKey: 'baseUnit',
    header: () => <T>Base unit</T>,
    cell: ({ row }) => (
      <>
        {row.original.variable && 
          <Badge variant='outline'>
            1 {row.original.baseUnit}
          </Badge>
        }
        {
          !row.original.variable && <span className="text-muted-foreground">—</span>
        }
      </>
    )
  },
  {
    accessorKey: 'unitCount',
    header: () => <T>In stock</T>
  },
  {
    id: "actions",
    size: 10,
    enableHiding: false,
    cell: ({ row }) => {
      return (
        <ProductActions
          value={row.original}
          handleDelete={deleteProduct}
        />
      );
    }
  }
];