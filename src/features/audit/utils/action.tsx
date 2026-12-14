import { Badge } from "@/components/ui/badge";
import { T } from "@/lib/i18n";

/** "Sale Creation" → Created (green), "… Updated" → Edited, "… Paid" → Paid, "… Deletion" → Deleted (red). */
export function AuditAction({ name }: { name?: string }) {
  const n = (name ?? "").toLowerCase();
  if (n.includes("creat")) return <Badge variant="info-green"><T>Created</T></Badge>;
  if (n.includes("delet")) return <Badge variant="destructive"><T>Deleted</T></Badge>;
  if (n.includes("paid")) return <Badge variant="info-green"><T>Marked paid</T></Badge>;
  if (n.includes("updat") || n.includes("edit")) return <Badge variant="secondary"><T>Edited</T></Badge>;
  return <Badge variant="secondary">{name || <T>Change</T>}</Badge>;
}

