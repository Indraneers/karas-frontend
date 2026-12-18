import { openEditSheet } from "@/features/edit-sheet/store";
import { Section } from "@/components/section";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { TypographyH1 } from "@/components/ui/typography/h1";
import { getCustomerById } from "@/features/customer/api/customer";
import { getVehiclesByCustomerId } from "@/features/vehicle/api/vehicle";
import { getVehicleIcon } from "@/features/vehicle/utils/vehicle";
import { SaleHistory } from "@/features/sale/components/sale-rows";
import { PhoneLink } from "@/features/customer/components/phone-link";
import { formatMoney } from "@/features/currency/utils/currency";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Pencil, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTr } from "@/lib/i18n";

export const Route = createFileRoute("/_protected_layout/_dashboard_layout/customers/$customerId")({
  component: () => <CustomerDetailPage />,
});

const shown = (s?: string | null) => (s && s.trim() && s !== "-" ? s : null);

function CustomerDetailPage() {
  const { customerId } = Route.useParams();
  const customer = useQuery({ queryKey: ["customer", customerId], queryFn: () => getCustomerById(customerId) });
  const vehicles = useQuery({ queryKey: ["vehicles-customer", customerId], queryFn: () => getVehiclesByCustomerId(customerId) });
  const c = customer.data;
  const tr = useTr();
  const initials = (c?.name ?? "").split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();

  return (
    <Section className="pb-12">
      <SectionHeader className="justify-start gap-2">
        <Link to="/customers" className="text-sm text-muted-foreground hover:text-foreground">{tr("Customers")}</Link>
        <span className="text-muted-foreground/50">/</span>
        <TypographyH1 className="truncate">{c?.name ?? tr("Customer")}</TypographyH1>
      </SectionHeader>
      <SectionContent className="space-y-10 pt-2">
        <section className="flex flex-wrap items-center gap-5">
          {c ? (
            <span className="grid size-16 place-items-center rounded-full bg-foreground text-xl font-semibold text-background">{initials || "?"}</span>
          ) : (
            <Skeleton className="size-16 rounded-full" />
          )}
          <div className="min-w-0 flex-1">
            {c ? <div className="truncate text-[34px] font-semibold leading-tight tracking-tight">{c.name}</div> : <Skeleton className="h-9 w-56" />}
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-muted-foreground">
              {c ? (
                <>
                  <PhoneLink phone={c.contact} icon className="font-medium text-foreground" fallback={tr("No phone")} />
                  {shown(c.address) && <span className="truncate">· {c.address}</span>}
                </>
              ) : (
                <Skeleton className="h-4 w-40" />
              )}
            </div>
          </div>
          {!!c?.owed && c.owed > 0 && (
            <div className="rounded-[14px] bg-danger-soft px-4 py-2.5 text-right">
              <div className="text-xs font-medium text-destructive">{tr("Owes")}</div>
              <div className="text-2xl font-semibold tabular-nums tracking-tight text-destructive">{formatMoney(c.owed)}</div>
            </div>
          )}
          <Button variant="outline" className="h-10 rounded-full px-4" onClick={() => openEditSheet({ kind: "customer", id: customerId })}>
            <Pencil className="size-4" /> {tr("Edit")}
          </Button>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight">{tr("Vehicles")}</h2>
            <Button variant="ghost" size="sm" className="rounded-full" disabled={!c} onClick={() => c && openEditSheet({ kind: "vehicle", customer: c })}>
              <Plus className="size-4" /> {tr("Add vehicle")}
            </Button>
          </div>
          {vehicles.isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Skeleton className="h-20 rounded-[20px]" />
              <Skeleton className="h-20 rounded-[20px]" />
            </div>
          ) : vehicles.data?.length ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {vehicles.data.map((v) => {
                const plate = shown(v.plateNumber);
                const model = shown(v.makeAndModel);
                return (
                  <Link
                    key={v.id}
                    to="/vehicles/$vehicleId"
                    params={{ vehicleId: v.id! }}
                    className="flex items-center gap-3 rounded-[20px] border bg-card p-4 transition-colors hover:bg-secondary/40"
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary [&_svg]:size-6">{getVehicleIcon(v.vehicleType)}</span>
                    <div className="min-w-0 flex-1">
                      <div className={cn("truncate text-[17px] font-semibold", plate && "font-mono")}>{plate ?? model ?? tr("No plate")}</div>
                      <div className="truncate text-[13px] text-muted-foreground">
                        {[plate ? model : null, v.mileage ? `${v.mileage.toLocaleString()} km` : null].filter(Boolean).join(" · ") || tr("No details")}
                      </div>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{tr("No vehicles yet. Add one from a sale.")}</p>
          )}
        </section>

        <div className="-mx-4 lg:-mx-6">
          <SaleHistory filter={{ customerId }} />
        </div>
      </SectionContent>
    </Section>
  );
}
