// import { DatePickerWithRange } from '@/components/date-picker-range';
import { Section } from "@/components/section";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { TypographyH1 } from "@/components/ui/typography/h1";
import { SalesTable } from "@/features/sale/components/sales-table";
import { parseSaleFilterSearch } from "@/features/sale/utils/sale-filter";
import { createFileRoute } from "@tanstack/react-router";
import { SalesPopupFilter } from "@/features/sale/components/sale-filter";
import { SalesSearchBar } from "@/features/sale/components/sales-search-bar";
import { T, useTr } from "@/lib/i18n";
import { Segmented } from "@/features/sale/components/segmented";
import { StatusEnum } from "@/features/sale/types/sale";
import { getSales } from "@/features/sale/api/sale";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute(
  "/_protected_layout/_dashboard_layout/sales/",
)({
  component: () => <SalesPage />,
  validateSearch: parseSaleFilterSearch,
});

function SalesPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tr = useTr();
  const tab = search.status === StatusEnum.HOLD ? "owes" : search.status === StatusEnum.PAID ? "paid" : "all";
  // how many still owe us, whatever else is filtered
  const owing = useQuery({
    queryKey: ["sales", "owes-count"],
    queryFn: () => getSales({ status: StatusEnum.HOLD, page: 0, size: 1 }),
    select: (p) => p.totalElements,
  });

  return (
    <Section className="flex flex-col h-full">
      <SectionHeader>
        <TypographyH1><T>Sales</T></TypographyH1>
      </SectionHeader>
      <SectionContent>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            aria-label={tr("Show")}
            variant="solid"
            className="w-[264px] shrink-0"
            value={tab}
            onChange={(next) =>
              navigate({
                search: {
                  ...search,
                  status: next === "owes" ? StatusEnum.HOLD : next === "paid" ? StatusEnum.PAID : undefined,
                  page: 0,
                },
              })
            }
            options={[
              { value: "all", label: <T>All</T> },
              {
                value: "owes",
                label: (
                  <>
                    <T>Owes</T>
                    {!!owing.data && (
                      <span className="text-[13px] font-semibold tabular-nums text-destructive group-data-[on]:text-background/70">
                        {owing.data}
                      </span>
                    )}
                  </>
                ),
              },
              { value: "paid", label: <T>Paid</T> },
            ]}
          />
          <SalesSearchBar
            className="flex-1"
            value={search.q}
            onChange={(q) =>
              navigate({ search: { ...search, q: q || undefined, page: 0 } })
            }
          />
          <SalesPopupFilter />
        </div>
        <div className="mt-4 -mx-1">
          <SalesTable queryKey={["sales"]} />
        </div>
      </SectionContent>
    </Section>
  );
}
