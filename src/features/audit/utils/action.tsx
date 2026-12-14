import { Badge } from "@/components/ui/badge";

/** "Sale Creation" → Created (green), "… Updated" → Edited, "… Paid" → Paid, "… Deletion" → Deleted (red). */
export function AuditAction({ name }: { name?: string }) {
  const n = (name ?? "").toLowerCase();
  if (n.includes("creat")) return <Badge variant="info-green">Created</Badge>;
  if (n.includes("delet")) return <Badge variant="destructive">Deleted</Badge>;
  if (n.includes("paid")) return <Badge variant="info-green">Marked paid</Badge>;
  if (n.includes("updat") || n.includes("edit")) return <Badge variant="secondary">Edited</Badge>;
  return <Badge variant="secondary">{name || "Change"}</Badge>;
}

