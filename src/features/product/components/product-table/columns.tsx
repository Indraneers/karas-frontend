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
    header: 'Product Name',
    cell: ({ row }) => <div className="font-medium">{row.getValue('name')}</div>
  },
  {
    accessorKey: 'identifier',
    header: 'Identifier'
  },
  {
    accessorKey: 'subcategory.name',
    header: 'Category',
    cell: ({ row }) => (
      <Badge variant='outline' className="border-border text-foreground">
        {row.original.subcategory.name}
      </Badge>
    )
  },
  {
    accessorKey: 'variable',
    header: 'Type',
    cell: ({ row }) => (
      <ProductTypeBadge variable={row.original.variable} />
    )
  },
  {
    accessorKey: 'baseUnit',
    header: 'Base Unit',
    cell: ({ row }) => (
      <>
        {row.original.variable && 
          <Badge className="border-primary text-primary" variant='outline'>
            1{row.original.baseUnit}
          </Badge>
        }
        {
          !row.original.variable && "N/A"
        }
      </>
    )
  },
  {
    accessorKey: 'unitCount',
    header: 'Unit Quantity'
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