import { AppColumnDef } from "@/lib/table";
import { T } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Currency } from "@/components/currency";
import { calculateUnitItemTotalCost } from "../../utils/sale";
import { Item } from "../../types/item";
import { ProductIdentifier } from "@/features/product/components/product-identifier";
import { ItemQuantity } from "@/components/item-quantity";
import { cn } from "@/lib/utils";

export const itemColumns: AppColumnDef<Item>[] = [
  {
    accessorKey: "id",
    header: () => <div className="font-medium text-muted-foreground">ID</div>,
    cell: ({ row }) => (
      <div className="font-mono text-xs text-muted-foreground">
        #{row.original.id?.slice(0, 4)}
      </div>
    ),
  },
  {
    accessorKey: "type",
    header: () => <div className="font-medium text-muted-foreground"><T>Type</T></div>,
    cell: () => (
      <Badge variant="outline">
        <T>Product</T>
      </Badge>
    ),
  },
  {
    id: "name",
    header: () => <div className="font-medium text-muted-foreground"><T>Item</T></div>,
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <span className="font-medium text-foreground">{row.original.unit.product.name}</span>
        <ProductIdentifier identifier={row.original.unit.product.identifier} />
      </div>
    ),
  },
  {
    accessorKey: "price",
    header: () => <div className="text-right font-medium text-muted-foreground"><T>Price</T></div>,
    cell: ({ row }) => (
      <div className="text-right font-display tabular-nums text-foreground">
        <Currency amount={row.original.price} />
      </div>
    ),
  },
  {
    accessorKey: "discount",
    header: () => <div className="text-right font-medium text-muted-foreground"><T>Discount</T></div>,
    cell: ({ row }) => (
      <div
        className={cn(
          "text-right font-display tabular-nums",
          row.original.discount > 0 ? "text-destructive" : "text-muted-foreground/50"
        )}
      >
        {row.original.discount > 0 ? "−" : ""}
        <Currency amount={row.original.discount} />
      </div>
    ),
  },
  {
    accessorKey: "quantity",
    header: () => <div className="text-right font-medium text-muted-foreground"><T>Qty</T></div>,
    cell: ({ row }) => (
      <div className="text-right text-foreground">
        <ItemQuantity item={row.original} />
      </div>
    ),
  },
  {
    accessorKey: "Total",
    header: () => <div className="text-right font-medium text-muted-foreground"><T>Total</T></div>,
    cell: ({ row }) => (
      <div className="text-right font-display tabular-nums font-medium text-foreground">
        <Currency
          amount={calculateUnitItemTotalCost(
            row.original.price,
            row.original.discount,
            row.original
          )}
        />
      </div>
    ),
  },
];