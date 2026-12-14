import { AppColumnDef } from "@/lib/table";
import { AuditDTO } from "../../types/AuditDTO";
import { format } from "date-fns";
import { AuditAction } from "../../utils/action";
import { dateKm, T, useLang } from "@/lib/i18n";

function When({ at }: { at: AuditDTO["timestamp"] }) {
  const lang = useLang((s) => s.lang);
  return <>{format(at, 'd MMM yyyy, h:mm a', lang === 'km' ? { locale: dateKm } : undefined)}</>;
}

export const columns: AppColumnDef<AuditDTO>[] = [
  {
    accessorKey: 'name',
    header: () => <T>Action</T>,
    cell: ({ row }) => <AuditAction name={row.original.name} />
  },
  {
    accessorKey: 'resourceName',
    header: () => <T>What</T>,
    cell: ({ row }) => <span className="block max-w-[480px] truncate text-sm font-medium">{row.original.resourceName || '—'}</span>
  },
  {
    accessorKey: 'requestUrl',
    header: () => <T>Record</T>,
    cell: ({ row }) => {
      const id = row.original.requestUrl?.split('/').filter(Boolean)[1];
      return <span className="font-mono text-xs text-muted-foreground">{id ?? <T>new</T>}</span>;
    }
  },
  {
    accessorKey: 'user',
    header: () => <T>By</T>,
    cell: ({ row }) => <span className="text-sm">{row.original.user.username}</span>
  },
  {
    accessorKey: 'timestamp',
    header: () => <T>When</T>,
    cell: ({ row }) => <span className="text-sm tabular-nums text-muted-foreground"><When at={row.original.timestamp} /></span>
  }
];
