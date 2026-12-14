import { cn } from "@/lib/utils";

export function ProductIdentifier({ identifier, className } : { identifier?: string, className?: string }) {
  if (!identifier) return null;
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center whitespace-nowrap rounded-[5px] bg-secondary px-2 text-xs font-medium text-foreground",
        className
      )}
    >
      {identifier}
    </span>
  );
}