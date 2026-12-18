import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { LucideIcon } from "lucide-react";
import { useSidebarContent } from "../hooks/sidebar-content";

interface RailItemProps {
  Icon: LucideIcon;
  label: string;
  url: string;
  childRoutes?: RegExp[];
}

/**
 * One rail stop: icon over a short label (iPad tab-bar style), a 52px tall
 * touch target. Tooltips don't work on touch, so the label is always there.
 */
export function RailItem({ Icon, label, url, childRoutes }: RailItemProps) {
  const { isExternalLink, isActive } = useSidebarContent({ url, childRoutes });
  const cls = cn(
    // Every stop is the same 52px tile; only the active one is filled (the sliding pill).
    "relative z-[1] flex h-[52px] w-full flex-col items-center justify-start gap-1 rounded-xl px-1 pt-1.5 text-center outline-none transition-colors",
    "focus-visible:ring-2 focus-visible:ring-sidebar-ring",
    isActive ? "text-foreground" : "text-sidebar-foreground/65 hover:text-foreground",
  );
  const inner = (
    <>
      <Icon strokeWidth={isActive ? 2.1 : 1.8} className="size-[22px] shrink-0" />
      <span className={cn("block w-full truncate text-[11px] leading-4", isActive ? "font-semibold" : "font-medium")}>{label}</span>
    </>
  );
  const data = { "data-sidebar": "menu-button", "data-active": isActive, "aria-current": isActive ? ("page" as const) : undefined };
  return isExternalLink ? (
    <a href={url} target="_blank" rel="noreferrer" className={cls} {...data}>{inner}</a>
  ) : (
    <Link to={url} className={cls} {...data}>{inner}</Link>
  );
}
