import { CarFront, ChartColumn, ClipboardList, Cog, History, House, LucideIcon, Package, PackagePlus, ReceiptText, ShieldUser, Users, Wrench } from "lucide-react";
import { AppMode } from "@/features/app-config/utils/app-mode";
import type { TKey } from "@/lib/i18n";

export interface SideBarNavDataItem {
  icon: LucideIcon;
  title: TKey;
  url: string;
  childRoutes?: RegExp[];
  hideInMode?: AppMode[];
}

/**
 * Groups are separated by space only (no headings): sell → people → stock →
 * admin. "New sale" is pinned above them. Maintenance is left out: its page
 * is still a stub (see docs/phase3-ui-audit.md); Settings had a single child,
 * so it links straight to it. Users lives in Keycloak (opens a new tab).
 */
export const sidebarGroups: SideBarNavDataItem[][] = [
  [
    { icon: House, title: "nav.home", url: "/" },
    { icon: ReceiptText, title: "nav.sales", url: "/sales", childRoutes: [/^\/sales\/.*/] },
    { icon: ChartColumn, title: "nav.reports", url: "/reports", childRoutes: [/^\/reports(\/|$)/] },
  ],
  [
    { icon: Users, title: "nav.customers", url: "/customers", childRoutes: [/^\/customers\/.*/] },
    {
      icon: CarFront,
      title: "nav.vehicles",
      url: "/vehicles",
      childRoutes: [/^\/vehicles\/.*/],
      hideInMode: [AppMode.WHOLESALE],
    },
  ],
  [
    // Restock is the daily delivery job, so it gets its own row; Inventory owns every other /inventory page.
    { icon: PackagePlus, title: "nav.restock", url: "/inventory/restock", childRoutes: [/^\/inventory\/restock(\/|$)/] },
    { icon: Package, title: "nav.inventory", url: "/inventory/units", childRoutes: [/^\/inventory(\/(?!restock(\/|$)).*)?$/] },
    { icon: Wrench, title: "nav.services", url: "/services", childRoutes: [/^\/services\/.*/] },
  ],
  [
    { icon: History, title: "nav.activity", url: "/audit" },
    { icon: Cog, title: "nav.settings", url: "/setting/invoice", childRoutes: [/^\/setting\/.*/] },
    { icon: ShieldUser, title: "nav.users", url: import.meta.env.VITE_KEYCLOAK_URL + "/" },
  ],
];

export const newSaleItem: SideBarNavDataItem = {
  icon: ClipboardList,
  title: "nav.newSale",
  url: "/pos",
};
