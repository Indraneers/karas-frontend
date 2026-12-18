import { SidebarMenuButton } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, LucideIcon } from "lucide-react";
import { useSidebarContent } from "../hooks/sidebar-content";

interface SidebarMenuBtnWrapperProps {
  Icon: LucideIcon;
  children: React.ReactNode;
  url: string;
  childRoutes?: RegExp[];
  hint?: string;
  onNavigate?: () => void;
}

/** Linear-style nav row: dim by default, a faint ink wash when active. */
export function SidebarMenuBtnWrapper({ Icon, children, url, childRoutes, hint, onNavigate }: SidebarMenuBtnWrapperProps) {
  const { isExternalLink, isActive } = useSidebarContent({ url, childRoutes });
  const label = typeof children === "string" ? children : undefined;

  const inner = (
    <>
      <Icon strokeWidth={1.8} className={cn("size-4 shrink-0", isActive ? "text-foreground" : "text-sidebar-foreground/70")} />
      <span className="truncate group-data-[collapsible=icon]:hidden">{children}</span>
      {hint && (
        // Keyboard hint: meaningless on a touch screen.
        <span className="ml-auto text-xs text-sidebar-foreground/45 group-data-[collapsible=icon]:hidden pointer-coarse:hidden">
          {hint}
        </span>
      )}
      {isExternalLink && (
        <ArrowUpRight className="ml-auto size-3.5 text-sidebar-foreground/40 group-data-[collapsible=icon]:hidden" />
      )}
    </>
  );

  return (
    <SidebarMenuButton
      asChild
      tooltip={label}
      isActive={isActive}
      className={cn(
        "h-[34px] pointer-coarse:h-11 gap-2.5 rounded-lg px-2.5 text-sm font-medium text-sidebar-foreground transition-colors",
        "hover:bg-sidebar-accent hover:text-foreground",
        "relative z-[1] data-[active=true]:bg-transparent data-[active=true]:text-foreground"
      )}
    >
      {isExternalLink ? (
        <a href={url} target="_blank" rel="noreferrer" onClick={onNavigate}>{inner}</a>
      ) : (
        <Link to={url} onClick={onNavigate}>{inner}</Link>
      )}
    </SidebarMenuButton>
  );
}
