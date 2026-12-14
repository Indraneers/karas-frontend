import { T } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";

/** Neutral tag: green/amber stay reserved for paid/held/stock meaning. */
export function ProductTypeBadge({ className, variable }: { className?: string; variable: boolean }) {
  return (
    <Badge variant="secondary" className={className}>
      <T>{variable ? "By volume" : "By count"}</T>
    </Badge>
  );
}
