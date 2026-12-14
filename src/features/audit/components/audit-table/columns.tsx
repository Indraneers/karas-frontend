import { AppColumnDef } from "@/lib/table";
import { AuditDTO } from "../../types/AuditDTO";
import { format } from "date-fns";
import { AuditAction } from "../../utils/action";

export const columns: AppColumnDef<AuditDTO>[] = [
  {
    accessorKey: 'name',
    header: 'Action',
    cell: ({ row }) => <AuditAction name={row.original.name} />
  },
  {
    accessorKey: 'resourceName',
    header: 'What',
    cell: ({ row }) => <span className="block max-w-[480px] truncate text-sm font-medium">{row.original.resourceName || '—'}</span>
  },
  {
    accessorKey: 'requestUrl',
    header: 'Record',
    cell: ({ row }) => {
      const id = row.original.requestUrl?.split('/').filter(Boolean)[1];
      return <span className="font-mono text-xs text-muted-foreground">{id ?? 'new'}</span>;
    }
  },
  {
    accessorKey: 'user',
    header: 'By',
    cell: ({ row }) => <span className="text-sm">{row.original.user.username}</span>
  },
  {
    accessorKey: 'timestamp',
    header: 'When',
    cell: ({ row }) => <span className="text-sm tabular-nums text-muted-foreground">{format(row.original.timestamp, 'd MMM yyyy, h:mm a')}</span>
  }
];
