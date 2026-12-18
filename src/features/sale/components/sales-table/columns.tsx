import { AppColumnDef } from "@/lib/table";
import { dateKm, T, useLang, useTr } from "@/lib/i18n";
import { Sale } from "../../types/sale";
import { format, isBefore, startOfDay } from 'date-fns';
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { getTotal } from "../../utils/sale";
import { StatusEnum } from "../../types/sale";
import { convertRawCurrencyToDisplayCurrency } from "@/features/currency/utils/currency";
import { CustomLink } from "@/components/link";
import { StatusBadge } from "../status-badge";
import { SaleActions } from "../sale-actions";
import { deleteSale } from "../../api/sale";
import { Currency } from "@/components/currency";
import { getVehicleIcon } from "@/features/vehicle/utils/vehicle";

export const columns: AppColumnDef<Sale>[] = [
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
    accessorKey: 'id',
    header: () => <T>Invoice</T>,
    cell: ({ row }) => (
      <span className="font-mono text-xs text-muted-foreground">{String(row.original.id)}</span>
    )
  },
  {
    accessorKey: 'vehicle',
    header: () => <T>Vehicle</T>,
    cell: ({ row }) => {
      const { vehicle, customer } = row.original;
      const plate = vehicle?.plateNumber && vehicle.plateNumber !== '-' ? vehicle.plateNumber : null;
      const model = vehicle?.makeAndModel && vehicle.makeAndModel.trim() && vehicle.makeAndModel !== '-' ? vehicle.makeAndModel : null;
      return (
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary [&_svg]:size-5">
            {getVehicleIcon(vehicle?.vehicleType)}
          </span>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className={plate ? "font-mono text-sm font-semibold text-foreground" : "text-sm font-semibold text-foreground"}>
              {plate ?? model ?? <T>Walk-in</T>}
            </span>
            <span className="text-[13px] text-muted-foreground truncate max-w-[280px]">
              {[customer?.name && customer.name !== (plate ?? model ?? 'Walk-in') ? customer.name : null, plate ? model : null].filter(Boolean).join(' · ') || <T>No plate</T>}
            </span>
          </div>
        </div>
      );
    }
  },
  {
    id: 'items',
    header: () => <T>Items</T>,
    cell: ({ row }) => {
      const names = row.original.items.map((i) => i.unit?.product?.name || i.unit?.name).filter(Boolean);
      const services = row.original.maintenance?.services.map((s) => s.service.name) ?? [];
      const all = [...names, ...services];
      if (!all.length) return <span className="text-sm text-muted-foreground">—</span>;
      return <ItemsCell names={all} />;
    }
  },
  {
    accessorKey: 'status',
    header: () => <T>Status</T>,
    cell: ({ row }) => {
      const s = row.original;
      const total = getTotal({
        items: s.items,
        maintenanceServices: s.maintenance ? s.maintenance.services : [],
        discount: s.discount
      });
      const owes = s.status === StatusEnum.HOLD && s.paidAmount != null
        ? Math.max(0, total - (s.paidAmount ?? 0))
        : 0;
      return (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <StatusBadge status={s.status} owes={owes > 0 ? '$' + convertRawCurrencyToDisplayCurrency(owes) : undefined} />
          {s.status === StatusEnum.HOLD && s.dueAt && <DueDate value={s.dueAt} />}
        </div>
      );
    }
  },
  {
    id: 'total',
    header: () => <div className="text-right"><T>Total</T></div>,
    cell: ({ row }) => {
      const { items } = row.original;
      const total = getTotal({
        items,
        maintenanceServices: row.original.maintenance ? row.original.maintenance.services : [],
        discount: row.original.discount
      });
      return (
        <div className="text-right tabular-nums font-semibold text-foreground">
          <Currency amount={total} />
        </div>
      );
    }
  },
  {
    accessorKey: 'createdAt',
    header: () => <T>Date</T>,
    cell: ({ row }) => (
      <DateCell value={row.getValue('createdAt')} />
    )
  },
  {
    accessorKey: 'user.username',
    header: () => <T>By</T>,
    cell: ({ row }) => (
      <CustomLink to={'/users/' + row.original.user.id}>
        {row.original.user.username}
      </CustomLink>
    )
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      return (
        <SaleActions 
          value={row.original}
          handleDelete={deleteSale}
        />
      );
    }
  }
];

/** First item, then "+2 more" with the full list on hover. */
export function ItemsCell({ names }: { names: string[] }) {
  const [first, ...rest] = names;
  const tr = useTr();
  return (
    <div className="flex max-w-[340px] min-w-0 flex-col" title={names.join("\n")}>
      <span className="truncate text-sm">{first}</span>
      {rest.length > 0 && (
        <span className="truncate text-[13px] text-muted-foreground">
          {tr("+{n} more", { n: rest.length })} · {rest.slice(0, 2).join(", ")}{rest.length > 2 ? "…" : ""}
        </span>
      )}
    </div>
  );
}

/** "due 25 Dec", red once the day has passed. */
function DueDate({ value }: { value: string }) {
  const lang = useLang((s) => s.lang);
  const tr = useTr();
  const due = new Date(value);
  const late = isBefore(startOfDay(due), startOfDay(new Date()));
  const date = format(due, 'd MMM', lang === 'km' ? { locale: dateKm } : undefined);
  return (
    <span className={cn("text-xs tabular-nums", late ? "font-medium text-destructive" : "text-muted-foreground")}>
      {late ? tr("late · {date}", { date }) : tr("due {date}", { date })}
    </span>
  );
}

function DateCell({ value }: { value: Date }) {
  const lang = useLang((s) => s.lang);
  return (
    <span className="text-sm text-muted-foreground tabular-nums">
      {format(value, 'd MMM yyyy, h:mm a', lang === 'km' ? { locale: dateKm } : undefined)}
    </span>
  );
}
