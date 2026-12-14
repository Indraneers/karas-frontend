import { T, trNow } from "@/lib/i18n";
import { Checkbox } from "@/components/ui/checkbox";
import { AppColumnDef } from "@/lib/table";
import { Unit } from "@/features/unit/types/unit";
import { deleteUnit } from "../../api/unit";
import { ProductCell, ToBaseUnitCell, PriceCell, UnitQuantityCell } from "../unit-table";
import { ProductTypeBadge } from "@/features/product/components/product-type-badge";
import { UnitActions } from "../unit-actions";

export const columns: AppColumnDef<Unit>[] = [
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
    header: () => <T>Unit</T>,
    cell: ({ row }) => <div className="font-medium">{row.getValue('name')}</div>
  },
  {
    accessorKey: 'product',
    header: () => <T>Product</T>,
    cell: ({ row }) => (
      <ProductCell product={row.original.product} />
    )
  },
  {
    accessorKey: 'product.variable',
    header: () => <T>Type</T>,
    cell: ({ row }) => (
      <ProductTypeBadge variable={row.original.product.variable} />
    )
  },
  {
    accessorKey: 'toBaseUnit',
    header: () => <T>Base unit</T>,
    cell: ({ row }) => 
      <ToBaseUnitCell 
        product={row.original.product}
        toBaseUnit={row.original.toBaseUnit} 
      />
  },
  {
    accessorKey: 'price',
    header: () => <T>Price</T>,
    cell: ({ row }) => 
      <PriceCell 
        product={row.original.product}
        price={row.original.price}
      />
  },
  {
    accessorKey: 'quantity',
    header: () => <T>In stock</T>,
    cell: ({ row }) => 
      <UnitQuantityCell
        product={row.original.product}
        quantity={row.original.quantity} 
        toBaseUnit={row.original.toBaseUnit} 
      />
  },
  {
    id: "actions",
    size: 10,
    cell: ({ row }) => {
      return (
        <UnitActions
          value={row.original}
          handleDelete={deleteUnit}
        />
      );
    }
  }
];