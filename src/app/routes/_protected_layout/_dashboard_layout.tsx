import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { MainContent } from "@/components/main-content";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/sidebar/components/app-sidebar";
import { Header } from "@/components/header";
import { EditSheets } from "@/features/edit-sheet/edit-sheets";
import { useTabletRail } from "@/components/sidebar/hooks/use-rail";
export const Route = createFileRoute("/_protected_layout/_dashboard_layout")({
  component: () => <DashboardLayout />,
});

function DashboardLayout() {
  const { pathname } = useLocation();
  const onPos = isPosPath(pathname);
  // Tablets: the labelled icon rail on every page (no jump between pages).
  const tablet = useTabletRail();
  // Desktop: the POS and Restock get the room: the sidebar folds to the rail there and comes back as it was elsewhere.
  const [open, setOpen] = useState(() => !onPos && readSidebarCookie());
  const before = useRef(readSidebarCookie());
  const wasPos = useRef(onPos);
  useEffect(() => {
    if (onPos && !wasPos.current) {
      before.current = open;
      setOpen(false);
    } else if (!onPos && wasPos.current) {
      setOpen(before.current);
    }
    wasPos.current = onPos;
  }, [onPos]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <SidebarProvider
      open={tablet ? false : open}
      onOpenChange={tablet ? noop : setOpen}
      style={{ "--sidebar-width-icon": "5.25rem" } as React.CSSProperties}
    >
      <AppSidebar />
      {/* One flat surface: no framed panel, the sidebar is set apart by a hairline only. */}
      <SidebarInset className="flex h-svh flex-col overflow-hidden bg-card">
        <Header className="md:hidden">
          <SidebarTrigger />
        </Header>
        <MainContent className="flex-1 overflow-auto">
          <PageTransition />
        </MainContent>
      </SidebarInset>
      <EditSheets />
    </SidebarProvider>
  );
}

/** Each page fades up a few px on navigation (keyed by path). */
function PageTransition() {
  const { pathname } = useLocation();
  return (
    <div
      key={pathname}
      className="karas-page-in h-full"
    >
      <Outlet />
    </div>
  );
}

function noop() {}

function readSidebarCookie() {
  const m = document.cookie.match(/(?:^|; )sidebar:state=(true|false)/);
  return m ? m[1] === "true" : true;
}

function isPosPath(pathname: string) {
  return pathname === "/pos" || pathname.startsWith("/sales/edit") || pathname.startsWith("/inventory/restock");
}
