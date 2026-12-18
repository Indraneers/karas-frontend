import { Section } from "@/components/section";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { TypographyH1 } from "@/components/ui/typography/h1";
import {
  AverageOrderValueCard,
  MonthStrip,
  MonthlyCustomersCard,
  MonthlySalesCard,
  MonthlyVehiclesCard,
  PaymentMixCard,
  StaffPerformanceCard,
  TopCustomersCard,
  TopProductsCard,
  TotalWeeklyCustomersCard,
  TotalWeeklySalesCard,
  TotalWeeklyVehiclesCard,
  WeeklyCustomerCard,
  WeeklySalesCard,
  WeeklyVehiclesCard
} from "@/features/analytic/components/analytic-card";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { format } from "date-fns";
import { TodayPanel } from "@/features/analytic/components/today-panel";
import { dateKm, T, useLang } from "@/lib/i18n";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_protected_layout/_dashboard_layout/")({
  // Opening the app lands on New sale (where the shop spends the day); Home stays one tap away.
  beforeLoad: () => {
    if (!sessionStorage.getItem("karas.landed")) {
      sessionStorage.setItem("karas.landed", "1");
      throw redirect({ to: "/pos", replace: true });
    }
  },
  component: () => <Homepage />
});

interface BlockProps {
  label: string;
  children: React.ReactNode;
}

function Block({ label, children }: BlockProps) {
  return (
    <section className="space-y-4">
      <h2 className="text-[13px] font-medium text-muted-foreground">
        <T>{label}</T>
      </h2>
      {children}
    </section>
  );
}

export function Homepage() {
  const lang = useLang((s) => s.lang);
  return (
    <Section className="pb-12">
      <SectionHeader className="justify-start gap-2">
        <TypographyH1><T>Home</T></TypographyH1>
        <span className="text-sm text-muted-foreground">{lang === "km" ? format(new Date(), "EEEE d MMMM", { locale: dateKm }) : format(new Date(), "EEE d MMM")}</span>
        <Link to="/pos" className="ml-auto inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <T>New sale</T>
        </Link>
      </SectionHeader>
      <SectionContent className="space-y-10">
        <TodayPanel />

        <Block label="Past 30 days">
          <MonthStrip />
        </Block>

        <MoreStats />
      </SectionContent>
    </Section>
  );
}

const MORE_KEY = "karas.home.more";

/**
 * Everything past the daily numbers (weekly tiles, charts, top lists) folds
 * away behind one "More" row. It mounts on first open, so Home stays quick.
 */
function MoreStats() {
  const [open, setOpen] = useState(() => localStorage.getItem(MORE_KEY) === "1");
  const toggle = () => {
    const next = !open;
    setOpen(next);
    try { localStorage.setItem(MORE_KEY, next ? "1" : "0"); } catch { /* ignore */ }
  };
  return (
    <div className="space-y-10">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="-mx-4 flex h-12 w-[calc(100%+2rem)] items-center gap-2 border-y px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground lg:-mx-6 lg:w-[calc(100%+3rem)] lg:px-6"
      >
        <T>{open ? "Show less" : "Show more"}</T>
        <ChevronDown className={cn("size-4 transition-transform duration-300", open && "rotate-180")} />
      </button>
      {open && (
        <div className="karas-page-in space-y-10">
          <Block label="Past 7 days">
            <div className="-mx-4 grid grid-cols-1 border-y sm:grid-cols-3 lg:-mx-6 [&>*]:rounded-none [&>*]:border-0 [&>*]:border-b [&>*]:bg-transparent [&>*]:shadow-none sm:[&>*]:border-b-0 sm:[&>*]:border-r sm:[&>*:last-child]:border-r-0">
              <TotalWeeklySalesCard />
              <TotalWeeklyCustomersCard />
              <TotalWeeklyVehiclesCard />
            </div>
          </Block>

          <Block label="Sales">
            <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
              <div className="lg:col-span-1">
                <WeeklySalesCard />
              </div>
              <div className="lg:col-span-2">
                <MonthlySalesCard />
              </div>
            </div>
            <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
              <TopProductsCard />
              <AverageOrderValueCard />
            </div>
          </Block>

          <Block label="Customers">
            <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
              <div className="lg:col-span-1">
                <WeeklyCustomerCard />
              </div>
              <div className="lg:col-span-2">
                <MonthlyCustomersCard />
              </div>
            </div>
            <TopCustomersCard />
          </Block>

          <Block label="Vehicles">
            <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
              <div className="lg:col-span-1">
                <WeeklyVehiclesCard />
              </div>
              <div className="lg:col-span-2">
                <MonthlyVehiclesCard />
              </div>
            </div>
          </Block>

          <Block label="Operations">
            <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
              <PaymentMixCard />
              <StaffPerformanceCard />
            </div>
          </Block>
        </div>
      )}
    </div>
  );
}
