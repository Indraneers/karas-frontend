import { createFileRoute, Outlet } from "@tanstack/react-router";
import { MainContent } from "@/components/main-content";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/sidebar/components/app-sidebar";
import { Header } from "@/components/header";
import { Separator } from "@/components/ui/separator";
import { UserProfile } from "@/features/auth/components/user-profile";
import { LogoutBtn } from "@/features/auth/components/logout-btn";
import { DemoBanner } from "@/components/demo-banner";

export const Route = createFileRoute("/_protected_layout/_dashboard_layout")({
  component: () => <DashboardLayout />,
});

function DashboardLayout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <div className="w-full h-screen max-h-screen">
        <SidebarInset className="z-20 flex flex-col h-full">
          <DemoBanner />
          <Header className="z-20 bg-background">
            <SidebarTrigger />
            <div className="flex justify-end items-center gap-4 w-full h-12">
              <UserProfile />
              <Separator className="h-8" orientation="vertical" />
              <LogoutBtn />
            </div>
          </Header>
          <MainContent className="mb-8 h-full">
            <Outlet />
          </MainContent>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
