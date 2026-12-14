import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useAuth } from "react-oidc-context";
import { LogOut } from "lucide-react";
import { sidebarGroups, newSaleItem } from "../data/sidebar-nav-list";
import { SidebarMenuBtnWrapper } from "./sidebar-menu-btn-wrapper";
import { getAppMode } from "@/features/app-config/utils/app-mode";

/**
 * Desktop sidebar that recedes: it sits on the page ground, the content lives
 * in an inset white panel. Open/closed is remembered (cookie, read on load)
 * and ⌘B / Ctrl+B toggles it. Tablets get the floating tab bar instead.
 */
export function AppSidebar() {
  const mode = getAppMode();
  const auth = useAuth();
  const user = auth.user?.profile;
  const name = (user?.name ?? user?.preferred_username ?? "").toString();
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="px-2 pt-3 pb-2">
        <div className="flex items-center gap-2 px-1 group-data-[collapsible=icon]:flex-col">
          <img src="/logo.png" alt="Grantt" className="h-6 w-auto shrink-0 object-contain" />
          <span className="truncate text-sm font-semibold group-data-[collapsible=icon]:hidden">Grantt</span>
          <SidebarTrigger className="ml-auto size-7 text-sidebar-foreground/60 group-data-[collapsible=icon]:ml-0" />
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-5 px-2 pt-1">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuBtnWrapper Icon={newSaleItem.icon} url={newSaleItem.url} hint="N">
              {newSaleItem.title}
            </SidebarMenuBtnWrapper>
          </SidebarMenuItem>
        </SidebarMenu>
        {sidebarGroups.map((group, gi) => {
          const items = group.filter((i) => !i.hideInMode?.includes(mode));
          if (!items.length) return null;
          return (
            <SidebarMenu key={gi} className="gap-0.5">
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuBtnWrapper Icon={item.icon} url={item.url} childRoutes={item.childRoutes}>
                    {item.title}
                  </SidebarMenuBtnWrapper>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="px-3 pb-3">
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:justify-center">
          <span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-foreground text-[10px] font-semibold text-background">
            {initials}
          </span>
          <span className="truncate text-sm text-sidebar-foreground group-data-[collapsible=icon]:hidden">
            {name}
          </span>
          <button
            type="button"
            onClick={() => void auth.signoutRedirect()}
            className="ml-auto grid size-7 place-items-center rounded-md text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-foreground group-data-[collapsible=icon]:hidden"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-4" strokeWidth={1.8} />
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
