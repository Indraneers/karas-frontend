import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AppMode, getAppMode, getAppModeLabel } from "../utils/app-mode";
import { T } from "@/lib/i18n";

export function AppModeBadge({ className }: { className?: string }) {
  const mode = getAppMode();

  return (
    <Badge
      variant="outline"
      className={cn([
        mode === AppMode.WHOLESALE && 'bg-warning-soft text-warning',
        className
      ])}
    >
      <T>{getAppModeLabel()}</T>
    </Badge>
  );
}
