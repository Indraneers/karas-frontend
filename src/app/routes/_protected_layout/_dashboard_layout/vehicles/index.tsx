import { PageLoading } from "@/components/page-loading";
import { Section } from "@/components/section";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { TypographyH1 } from "@/components/ui/typography/h1";
import { getVehicles } from "@/features/vehicle/api/vehicle";
import { NewVehicleButton } from "@/features/vehicle/components/new-vehicle.btn";
import { VehicleTable } from "@/features/vehicle/components/vehicle-table";
import { VehicleSearch } from "@/features/vehicle/components/vehicle-search";
import { createFileRoute } from "@tanstack/react-router";
import { useSearchPagination } from "@/hooks/use-search-pagination";
import { T } from "@/lib/i18n";

interface VehicleParams {
  page?: number;
  q?: string;
}

export const Route = createFileRoute(
  "/_protected_layout/_dashboard_layout/vehicles/",
)({
  component: () => <VehiclePage />,
  validateSearch: (search: Record<string, unknown>): VehicleParams => {
    return {
      page: (search.page as number) || 0,
      q: (search.q as string) || undefined,
    };
  },
});

function VehiclePage() {
  const { q, setQ, data, isLoading, paginationDetail } = useSearchPagination({
    getEntity: getVehicles,
    key: ["vehicles"],
  });

  return (
    <Section>
      <SectionHeader>
        <TypographyH1><T>Vehicles</T></TypographyH1>
      </SectionHeader>
      <SectionContent>
        <div className="flex justify-between gap-8">
          <VehicleSearch className="w-[400px]" value={q} onChange={setQ} />
          <NewVehicleButton />
        </div>
        {(isLoading || !data) && <PageLoading />}
        {!isLoading && data && (
          <div className="mt-4 -mx-1">
              <VehicleTable
                paginationDetail={paginationDetail}
                data={data.content}
                className="mt-4"
              />
            </div>
        )}
      </SectionContent>
    </Section>
  );
}
