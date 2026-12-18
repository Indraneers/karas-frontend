import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "react-oidc-context";
import { LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useLang, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { sidebarGroups, newSaleItem } from "../data/sidebar-nav-list";
import { SidebarMenuBtnWrapper } from "./sidebar-menu-btn-wrapper";
import { RailItem } from "./rail-item";
import { useTabletRail } from "../hooks/use-rail";
import { getAppMode } from "@/features/app-config/utils/app-mode";

/**
 * Desktop sidebar that recedes: it sits on the page ground, the content lives
 * in an inset white panel. Open/closed is remembered (cookie, read on load)
 * and ⌘B / Ctrl+B toggles it. Folded (tablets always, desktop on POS and
 * Restock) it becomes a labelled rail that still holds theme, language and
 * sign out. Phones get a drawer that closes once you pick a page.
 */
export function AppSidebar() {
  const mode = getAppMode();
  const t = useT();
  const { lang, setLang } = useLang();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const { pathname } = useLocation();
  const { state, isMobile, openMobile, setOpenMobile } = useSidebar();
  const rail = state === "collapsed" && !isMobile;
  const tablet = useTabletRail();
  // Phone drawer: picking a page closes it.
  useEffect(() => { setOpenMobile(false); }, [pathname, setOpenMobile]);
  const closeDrawer = () => { if (isMobile) setOpenMobile(false); };
  const navRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState({ top: 0, height: 0 });

  // Slide one shared highlight to the active row. Rows also move without a page
  // change (Khmer text is taller, the sidebar folds, fonts load), so watch them.
  useLayoutEffect(() => {
    const root = navRef.current;
    if (!root) return;
    const measure = () => {
      const el = root.querySelector<HTMLElement>('[data-sidebar="menu-button"][data-active="true"]');
      if (!el) { setPill((p) => ({ ...p, height: 0 })); return; }
      const r = root.getBoundingClientRect();
      const e = el.getBoundingClientRect();
      const top = e.top - r.top + root.scrollTop;
      setPill((p) => (p.top === top && p.height === e.height ? p : { top, height: e.height }));
    };
    measure();
    const rows = new ResizeObserver(measure);
    // The lists, not the buttons: folding the sidebar replaces the buttons.
    root.querySelectorAll('[data-sidebar="menu"]').forEach((el) => rows.observe(el));
    return () => rows.disconnect();
  }, [pathname, lang, mode, rail, openMobile]);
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

  const themeOptions = [
    { value: "light", label: <Sun className="size-4" strokeWidth={1.8} />, title: t("shell.light") },
    { value: "dark", label: <Moon className="size-4" strokeWidth={1.8} />, title: t("shell.dark") },
  ];
  const langOptions = [
    { value: "en", label: "EN", title: "English" },
    { value: "km", label: "ខ្មែរ", title: "ភាសាខ្មែរ" },
  ];

  return (
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarHeader className="px-2 pt-3 pb-2">
        <div className="flex items-center gap-2 px-1 group-data-[collapsible=icon]:flex-col">
          <img src="/logo.png" alt="Grantt" className="h-6 w-auto shrink-0 object-contain" />
          <span className="truncate text-sm font-semibold group-data-[collapsible=icon]:hidden">Grantt</span>
          {/* Tablets keep the rail; only desktop can open it out. */}
          {!tablet && (
            <SidebarTrigger className="ml-auto size-7 text-sidebar-foreground/60 group-data-[collapsible=icon]:ml-0" />
          )}
        </div>
      </SidebarHeader>

      <SidebarContent
        ref={navRef}
        className={cn("relative px-2 pt-1", rail ? "gap-3 group-data-[collapsible=icon]:overflow-y-auto" : "gap-5")}
      >
        <span
          aria-hidden
          className={cn("karas-nav-pill", rail ? "mx-2 rounded-xl" : "mx-2")}
          style={{ transform: `translateY(${pill.top}px)`, height: pill.height, opacity: pill.height ? 1 : 0 }}
        />
        {rail ? (
          <>
            <ul data-sidebar="menu" className="flex flex-col gap-1">
              <li><RailItem Icon={newSaleItem.icon} url={newSaleItem.url} label={t(newSaleItem.title)} /></li>
            </ul>
            {sidebarGroups.map((group, gi) => {
              const items = group.filter((i) => !i.hideInMode?.includes(mode));
              if (!items.length) return null;
              return (
                <ul key={gi} data-sidebar="menu" className="flex flex-col gap-1">
                  {items.map((item) => (
                    <li key={item.title}>
                      <RailItem Icon={item.icon} url={item.url} childRoutes={item.childRoutes} label={t(item.title)} />
                    </li>
                  ))}
                </ul>
              );
            })}
          </>
        ) : (
        <>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuBtnWrapper Icon={newSaleItem.icon} url={newSaleItem.url} hint="N" onNavigate={closeDrawer}>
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
                  <SidebarMenuBtnWrapper Icon={item.icon} url={item.url} childRoutes={item.childRoutes} onNavigate={closeDrawer}>
                    {t(item.title)}
                  </SidebarMenuBtnWrapper>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          );
        })}
        </>
        )}
      </SidebarContent>

      {rail ? (
        <SidebarFooter className="items-stretch gap-2 px-2 pb-3">
          {/* Language stays in view; theme and sign out sit behind the avatar. */}
          <Segmented
            className="h-11"
            label={t("shell.language")}
            value={lang}
            onChange={(v) => setLang(v as "en" | "km")}
            options={langOptions}
          />
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                title={name}
                aria-label={name || t("shell.signOut")}
                className="grid h-11 w-full place-items-center rounded-xl hover:bg-sidebar-accent"
              >
                <span className="grid size-8 place-items-center rounded-full bg-foreground text-xs font-semibold text-background">{initials}</span>
              </button>
            </PopoverTrigger>
            <PopoverContent side="right" align="end" className="w-56 rounded-2xl p-2">
              <div className="truncate px-2 pb-2 pt-1 text-sm font-medium">{name}</div>
              <Segmented
                className="mb-1 h-11"
                label={t("shell.theme")}
                value={dark ? "dark" : "light"}
                onChange={(v) => setTheme(v)}
                options={themeOptions}
              />
              <button
                type="button"
                onClick={() => void auth.signoutRedirect()}
                className="flex h-11 w-full items-center gap-2 rounded-xl px-2 text-sm hover:bg-accent"
              >
                <LogOut className="size-4" strokeWidth={1.8} /> {t("shell.signOut")}
              </button>
            </PopoverContent>
          </Popover>
        </SidebarFooter>
      ) : (
      <SidebarFooter className="gap-3 px-3 pb-3">
        {/* Theme and language are always in view: two small switches, one row. */}
        <div className="grid grid-cols-2 gap-2">
          <Segmented
            label={t("shell.theme")}
            value={dark ? "dark" : "light"}
            onChange={(v) => setTheme(v)}
            options={themeOptions}
          />
          <Segmented
            label={t("shell.language")}
            value={lang}
            onChange={(v) => setLang(v as "en" | "km")}
            options={langOptions}
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-foreground text-[11px] font-semibold text-background" title={name}>
            {initials}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm text-sidebar-foreground">{name}</span>
          <button
            type="button"
            onClick={() => void auth.signoutRedirect()}
            title={t("shell.signOut")}
            aria-label={t("shell.signOut")}
            className="grid size-8 shrink-0 place-items-center rounded-full text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-foreground pointer-coarse:size-11"
          >
            <LogOut className="size-4" strokeWidth={1.8} />
          </button>
        </div>
      </SidebarFooter>
      )}
    </Sidebar>
  );
}


/** Two-option switch with a sliding white lozenge. */
function Segmented({
  label,
  value,
  onChange,
  options,
  className,
}: {
  className?: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: React.ReactNode; title: string }[];
}) {
  const i = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div role="radiogroup" aria-label={label} className={cn("relative grid h-9 grid-cols-2 rounded-full bg-sidebar-accent p-0.5", className)}>
      <span
        aria-hidden
        className="absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-card shadow-[0_1px_2px_rgba(18,18,17,.12)] transition-transform duration-300 ease-[cubic-bezier(.2,.9,.25,1.15)]"
        style={{ transform: `translateX(${i * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "relative z-[1] grid place-items-center rounded-full text-xs font-medium transition-colors",
            o.value === value ? "text-foreground" : "text-sidebar-foreground/55 hover:text-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
