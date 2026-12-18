import { PhoneLink } from "@/features/customer/components/phone-link";
import { openEditSheet } from "@/features/edit-sheet/store";
import { Section } from "@/components/section";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { TypographyH1 } from "@/components/ui/typography/h1";
import { getVehicleById } from "@/features/vehicle/api/vehicle";
import { getVehicleIcon } from "@/features/vehicle/utils/vehicle";
import { SaleHistory } from "@/features/sale/components/sale-rows";
import { Facts } from "@/features/sale/components/sale-detail";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTr } from "@/lib/i18n";

export const Route = createFileRoute("/_protected_layout/_dashboard_layout/vehicles/$vehicleId")({
  component: () => <VehicleDetailPage />,
});

const shown = (s?: string | null) => (s && s.trim() && s !== "-" ? s : null);

function VehicleDetailPage() {
  const { vehicleId } = Route.useParams();
  const q = useQuery({ queryKey: ["vehicle", vehicleId], queryFn: () => getVehicleById(vehicleId) });
  const v = q.data;
  const plate = shown(v?.plateNumber);
  const model = shown(v?.makeAndModel);
  const c = v?.customer;
  const tr = useTr();

  return (
    <Section className="pb-12">
      <SectionHeader className="justify-start gap-2">
        <Link to="/vehicles" className="text-sm text-muted-foreground hover:text-foreground">{tr("Vehicles")}</Link>
        <span className="text-muted-foreground/50">/</span>
        <TypographyH1 className={cn("truncate", plate && "font-mono")}>{plate ?? model ?? tr("Vehicle")}</TypographyH1>
      </SectionHeader>
      <SectionContent className="space-y-10 pt-2">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className="flex flex-wrap items-center gap-5">
            {v ? (
              <span className="grid size-20 place-items-center rounded-[24px] bg-secondary [&_svg]:size-10">{getVehicleIcon(v.vehicleType)}</span>
            ) : (
              <Skeleton className="size-20 rounded-[24px]" />
            )}
            <div className="min-w-0 flex-1">
              {v ? (
                <div className={cn("truncate text-[40px] font-semibold leading-tight tracking-tight", plate && "font-mono")}>{plate ?? model ?? tr("No plate")}</div>
              ) : (
                <Skeleton className="h-10 w-56" />
              )}
              <div className="mt-1 text-sm text-muted-foreground">{v ? (plate ? model : null) ?? "" : ""}</div>
              {v && (
                <div className="mt-3 text-[13px] font-medium text-muted-foreground">
                  {tr("Odometer")} <span className="ml-1 text-[22px] font-semibold tabular-nums text-foreground">{v.mileage ? v.mileage.toLocaleString() : "—"}</span> km
                </div>
              )}
            </div>
            <Button variant="outline" className="h-10 rounded-full px-4" onClick={() => openEditSheet({ kind: "vehicle", id: vehicleId })}>
              <Pencil className="size-4" /> {tr("Edit")}
            </Button>
          </section>
          <aside className="space-y-4">
            {c?.id && (
              <div className="relative flex items-center gap-3 rounded-[20px] border bg-card p-4 transition-colors hover:bg-secondary/40">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-foreground text-sm font-semibold text-background">
                  {c.name.split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <Link to="/customers/$customerId" params={{ customerId: c.id }} className="block truncate text-[17px] font-semibold after:absolute after:inset-0 after:rounded-[20px]">
                    {c.name}
                  </Link>
                  <div className="truncate text-[13px] text-muted-foreground">
                    <PhoneLink phone={c.contact} icon className="relative z-10" fallback={tr("No phone")} />
                  </div>
                </div>
                <ChevronRight className="size-4 text-muted-foreground" />
              </div>
            )}
            <div className="rounded-[20px] border bg-card p-5">
              <Facts
                rows={[
                  [tr("Make and model"), model ?? "—"],
                  [tr("VIN"), shown(v?.vinNo) ? <span className="font-mono">{v?.vinNo}</span> : "—"],
                  [tr("Engine no."), shown(v?.engineNo) ? <span className="font-mono">{v?.engineNo}</span> : "—"],
                ]}
              />
              {shown(v?.note) && <p className="mt-4 border-t pt-4 text-sm text-muted-foreground">{v?.note}</p>}
            </div>
          </aside>
        </div>

        <div className="-mx-4 lg:-mx-6">
          <SaleHistory filter={{ vehicleId }} showVehicle={false} title={tr("Visits")} />
        </div>
      </SectionContent>
    </Section>
  );
}
