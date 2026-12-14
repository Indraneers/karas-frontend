import { T } from "@/lib/i18n";
import { AppColumnDef } from "@/lib/table";
import { Unit } from "@/features/unit/types/unit";
import { deleteUnit } from "../../api/unit";
import { ItemCell, PackPriceCell, StockCell, TypeCell } from "../stock-view";
import { UnitActions } from "../unit-actions";

export const columns: AppColumnDef<Unit>[] = [
  {
    accessorKey: 'name',
    header: () => <T>Item</T>,
    cell: ({ row }) => <ItemCell unit={row.original} />
  },
  {
    id: 'type',
    header: () => <T>Sold</T>,
    cell: ({ row }) => <TypeCell unit={row.original} />,
    size: 120
  },
  {
    accessorKey: 'price',
    header: () => <div className="text-right"><T>Price</T></div>,
    cell: ({ row }) => <PackPriceCell unit={row.original} />,
    size: 140
  },
  {
    accessorKey: 'quantity',
    header: () => <div className="text-right"><T>In stock</T></div>,
    cell: ({ row }) => <StockCell unit={row.original} />,
    size: 170
  },
  {
    id: "actions",
    size: 10,
    cell: ({ row }) => <UnitActions value={row.original} handleDelete={deleteUnit} />
  }
];
