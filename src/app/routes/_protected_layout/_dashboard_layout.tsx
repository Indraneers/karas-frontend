import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { MainContent } from "@/components/main-content";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/sidebar/components/app-sidebar";
import { Header } from "@/components/header";
import { EditSheets } from "@/features/edit-sheet/edit-sheets";
export const Route = createFileRoute("/_protected_layout/_dashboard_layout")({
  component: () => <DashboardLayout />,
});

function DashboardLayout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex flex-col h-svh md:h-[calc(100svh-1rem)] overflow-hidden bg-card md:rounded-2xl md:border md:shadow-[0_1px_2px_rgba(18,18,17,0.06)]">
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
    <div key={pathname} className="karas-page-in h-full">
      <Outlet />
    </div>
  );
}
