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
import { LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLang, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "@tanstack/react-router";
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
  const t = useT();
  const { lang, setLang } = useLang();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const { pathname } = useLocation();
  const navRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState({ top: 0, height: 0 });

  // Measure the active row and slide one shared highlight to it.
  useLayoutEffect(() => {
    const root = navRef.current;
    const el = root?.querySelector<HTMLElement>('[data-sidebar="menu-button"][data-active="true"]');
    if (!root || !el) { setPill((p) => ({ ...p, height: 0 })); return; }
    const r = root.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    setPill({ top: e.top - r.top + root.scrollTop, height: e.height });
  }, [pathname]);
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

      <SidebarContent ref={navRef} className="relative gap-5 px-2 pt-1">
        <span
          aria-hidden
          className="karas-nav-pill mx-2"
          style={{ transform: `translateY(${pill.top}px)`, height: pill.height, opacity: pill.height ? 1 : 0 }}
        />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuBtnWrapper Icon={newSaleItem.icon} url={newSaleItem.url} hint="N">
              {t(newSaleItem.title)}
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
                    {t(item.title)}
                  </SidebarMenuBtnWrapper>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="px-3 pb-3">
        {/* One plain row (design language): avatar · name · EN / ខ្មែរ.
            Theme and sign-out live in the menu behind the name. */}
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:justify-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex min-w-0 items-center gap-2 rounded-md py-1 pr-1.5 text-left hover:text-foreground"
              >
                <span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-foreground text-[10px] font-semibold text-background">
                  {initials}
                </span>
                <span className="truncate text-sm text-sidebar-foreground group-data-[collapsible=icon]:hidden">
                  {name}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-52">
              <DropdownMenuItem onSelect={() => setTheme(dark ? "light" : "dark")}>
                {dark ? <Sun className="size-4" strokeWidth={1.8} /> : <Moon className="size-4" strokeWidth={1.8} />}
                {dark ? t("shell.light") : t("shell.dark")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void auth.signoutRedirect()}>
                <LogOut className="size-4" strokeWidth={1.8} />
                {t("shell.signOut")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <span className="ml-auto flex items-center text-xs group-data-[collapsible=icon]:hidden" aria-label={t("shell.language")}>
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={cn("px-0.5", lang === "en" ? "font-semibold text-foreground" : "text-sidebar-foreground/50 hover:text-foreground")}
            >
              EN
            </button>
            <span className="px-0.5 text-sidebar-foreground/30">/</span>
            <button
              type="button"
              onClick={() => setLang("km")}
              aria-pressed={lang === "km"}
              className={cn("px-0.5", lang === "km" ? "font-semibold text-foreground" : "text-sidebar-foreground/50 hover:text-foreground")}
            >
              ខ្មែរ
            </button>
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
