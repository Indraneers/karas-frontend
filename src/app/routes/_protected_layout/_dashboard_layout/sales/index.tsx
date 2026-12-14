// import { DatePickerWithRange } from '@/components/date-picker-range';
import { Section } from "@/components/section";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { Card, CardContent } from "@/components/ui/card";
import { TypographyH1 } from "@/components/ui/typography/h1";
import { SalesTable } from "@/features/sale/components/sales-table";
import { parseSaleFilterSearch } from "@/features/sale/utils/sale-filter";
import { createFileRoute } from "@tanstack/react-router";
import { SalesPopupFilter } from "@/features/sale/components/sale-filter";
import { SalesSearchBar } from "@/features/sale/components/sales-search-bar";

export const Route = createFileRoute(
  "/_protected_layout/_dashboard_layout/sales/",
)({
  component: () => <SalesPage />,
  validateSearch: parseSaleFilterSearch,
});

function SalesPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <Section className="flex flex-col h-full">
      <SectionHeader>
        <TypographyH1>Sales and Orders</TypographyH1>
      </SectionHeader>
      <SectionContent>
        <div className="flex items-center gap-2">
          <SalesSearchBar
            className="flex-1"
            value={search.q}
            onChange={(q) =>
              navigate({ search: { ...search, q: q || undefined, page: 0 } })
            }
          />
          <SalesPopupFilter />
        </div>
        <Card className="mt-4">
          <CardContent className="mt-4">
            <SalesTable className="mt-4" queryKey={["sales"]} />
          </CardContent>
        </Card>
      </SectionContent>
    </Section>
  );
}
