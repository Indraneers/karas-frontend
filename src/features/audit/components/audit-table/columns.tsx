import { AppColumnDef } from "@/lib/table";
import { AuditDTO } from "../../types/AuditDTO";
import { AuditAction } from "../../utils/action";
import { T } from "@/lib/i18n";
import { auditRef } from "../../utils/summary";
import { useStamp, useWho } from "../../utils/who";

function When({ at }: { at: AuditDTO["timestamp"] }) {
  return <>{useStamp()(at)}</>;
}

function Who({ username }: { username?: string }) {
  return <>{useWho()(username)}</>;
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
    // Invoice number for sales (also for new ones, read from the saved sale); UUIDs say nothing, so they stay hidden.
    cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{auditRef(row.original) ?? '—'}</span>
  },
  {
    accessorKey: 'user',
    header: () => <T>By</T>,
    cell: ({ row }) => <span className="text-sm"><Who username={row.original.user?.username} /></span>
  },
  {
    accessorKey: 'timestamp',
    header: () => <T>When</T>,
    cell: ({ row }) => <span className="text-sm tabular-nums text-muted-foreground"><When at={row.original.timestamp} /></span>
  }
];
