import { Phone } from "lucide-react";
import { cn } from "@/lib/utils";

const shown = (s?: string | null) => (s && s.trim() && s.trim() !== "-" ? s.trim() : null);

/** A phone number you can tap to call. Renders `fallback` when there is none. */
export function PhoneLink({
  phone,
  icon,
  className,
  fallback = "—",
}: {
  phone?: string | null;
  icon?: boolean;
  className?: string;
  fallback?: React.ReactNode;
}) {
  const p = shown(phone);
  if (!p) return <>{fallback}</>;
  return (
    <a
      href={"tel:" + p.replace(/[^\d+]/g, "")}
      onClick={(e) => e.stopPropagation()}
      className={cn("inline-flex items-center gap-1 tabular-nums underline-offset-4 hover:text-foreground hover:underline", className)}
    >
      {icon && <Phone className="size-3.5 shrink-0" />}
      {p}
    </a>
  );
}
