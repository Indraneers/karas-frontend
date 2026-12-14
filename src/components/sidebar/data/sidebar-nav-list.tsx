import { CarFront, ClipboardList, Cog, History, House, LucideIcon, Package, ReceiptText, ShieldUser, Users, Wrench } from "lucide-react";
import { AppMode } from "@/features/app-config/utils/app-mode";

export interface SideBarNavDataItem {
  icon: LucideIcon;
  title: string;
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
    { icon: House, title: "Home", url: "/" },
    { icon: ReceiptText, title: "Sales", url: "/sales", childRoutes: [/^\/sales\/.*/] },
  ],
  [
    { icon: Users, title: "Customers", url: "/customers", childRoutes: [/^\/customers\/.*/] },
    {
      icon: CarFront,
      title: "Vehicles",
      url: "/vehicles",
      childRoutes: [/^\/vehicles\/.*/],
      hideInMode: [AppMode.WHOLESALE],
    },
  ],
  [
    { icon: Package, title: "Products", url: "/inventory/units", childRoutes: [/^\/inventory\/.*/] },
    { icon: Wrench, title: "Services", url: "/services", childRoutes: [/^\/services\/.*/] },
  ],
  [
    { icon: History, title: "Activity", url: "/audit" },
    { icon: Cog, title: "Settings", url: "/setting/invoice", childRoutes: [/^\/setting\/.*/] },
    { icon: ShieldUser, title: "Users", url: import.meta.env.VITE_KEYCLOAK_URL + "/" },
  ],
];

export const newSaleItem: SideBarNavDataItem = {
  icon: ClipboardList,
  title: "New sale",
  url: "/pos",
};
