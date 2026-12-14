import { Section } from "@/components/section";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { TypographyH1 } from "@/components/ui/typography/h1";
import {
  AverageOrderValueCard,
  MonthlyCustomersCard,
  MonthlySalesCard,
  MonthlyVehiclesCard,
  PaymentMixCard,
  StaffPerformanceCard,
  TopCustomersCard,
  TopProductsCard,
  TotalMonthlCustomersCard,
  TotalMonthlVehiclesCard,
  TotalMonthlySalesCard,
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

        <Block label="This week and month">
          {/* flat strip, same as the stats under Today: no boxed cards */}
          <div className="-mx-4 grid grid-cols-1 border-y sm:grid-cols-2 lg:-mx-6 lg:grid-cols-3 [&>*]:rounded-none [&>*]:border-0 [&>*]:border-b [&>*]:bg-transparent [&>*]:shadow-none sm:[&>*]:border-r lg:[&>*:nth-child(3n)]:border-r-0 lg:[&>*:nth-child(n+4)]:border-b-0">
            <TotalWeeklySalesCard />
            <TotalWeeklyCustomersCard />
            <TotalWeeklyVehiclesCard />
            <TotalMonthlySalesCard />
            <TotalMonthlCustomersCard />
            <TotalMonthlVehiclesCard />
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
      </SectionContent>
    </Section>
  );
}
