import { Section } from "@/components/section";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { TypographyH1 } from "@/components/ui/typography/h1";
import { getSaleById } from "@/features/sale/api/sale";
import { convertSaleResponseDtoToSale } from "@/features/sale/utils/sale";
import { openInNewTab } from "@/lib/link";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SaleDetail } from "@/features/sale/components/sale-detail";
import { useCallback, useEffect, useRef } from "react";
import { useTr } from "@/lib/i18n";

interface SaleDetailSearch {
  print: boolean;
}

export const Route = createFileRoute(
  "/_protected_layout/_dashboard_layout/sales/$saleId",
)({
  component: () => <SaleDetailPage />,
  validateSearch: (search: Record<string, unknown>): SaleDetailSearch => {
    return {
      print: Boolean(search.print) || false,
    };
  },
});

function SaleDetailPage() {
  const { saleId } = Route.useParams();
  const { print } = Route.useSearch();
  const tr = useTr();
  const { isError, isLoading, data, isSuccess } = useQuery({
    queryKey: ["sale-", saleId],
    queryFn: () => getSaleById(saleId),
  });

  const hasRun = useRef(false);

  const goToPrint = useCallback(
    () => openInNewTab("/invoice/" + saleId + "?print=true"),
    [saleId],
  );

  useEffect(() => {
    if (!hasRun.current && print && isSuccess) {
      hasRun.current = true;
      goToPrint();
    }
  }, [goToPrint, print, isSuccess]);

  if (isError) {
    return (
      <Section>
        <SectionHeader>
          <TypographyH1>{tr("Sale {id}", { id: saleId })}</TypographyH1>
        </SectionHeader>
        <SectionContent>
          <p className="py-16 text-center text-sm text-muted-foreground">{tr("This sale couldn't be loaded. It may have been deleted.")}</p>
        </SectionContent>
      </Section>
    );
  }

  return (
    <Section className="pb-12">
      <SectionHeader className="justify-start gap-2">
        <Link to="/sales" className="text-sm text-muted-foreground hover:text-foreground">{tr("Sales")}</Link>
        <span className="text-muted-foreground/50">/</span>
        <TypographyH1 className="font-mono">{saleId}</TypographyH1>
      </SectionHeader>
      <SectionContent className="pt-2">
        {isLoading || !data ? (
          <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-6">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-14 w-64 rounded-xl" />
              <div className="space-y-3 pt-6">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-xl" />
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <Skeleton className="h-20 w-full rounded-[20px]" />
              <Skeleton className="h-20 w-full rounded-[20px]" />
              <Skeleton className="h-32 w-full rounded-[20px]" />
            </div>
          </div>
        ) : (
          <SaleDetail sale={convertSaleResponseDtoToSale(data)} />
        )}
      </SectionContent>
    </Section>
  );
}
