import { T, useTr } from "@/lib/i18n";
import { useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CategoryChips, StockFilter, StockSummary, useAllUnits } from "@/features/unit/components/stock-view";
import { packsOf, stockLevel } from "@/features/unit/utils/stock";
import { createFileRoute } from "@tanstack/react-router";
import { UnitList, UnitTable } from "@/features/unit/components/unit-table/index";
import { NewUnitButton } from "@/features/unit/components/new-unit-button";
import { RestockButton } from "@/features/unit/components/restock-button";
import { SectionContent } from "@/components/section-content";
import { UnitSearch } from "@/features/unit/components/unit-search";
import { convertUnitDtoToUnit } from "@/features/unit/util/convert";
import { getUnits } from "@/features/unit/api/unit";
import { useSearchPagination } from "@/hooks/use-search-pagination";

interface UnitParams {
  page?: number;
  categoryId?: string;
  stock?: StockFilter;
}

export const Route = createFileRoute(
  "/_protected_layout/_dashboard_layout/inventory/_inventory_layout/units/",
)({
  component: () => <UnitPage />,
  validateSearch: (search: Record<string, unknown>): UnitParams => ({
    page: (search.page as number) || 0,
    categoryId: (search.categoryId as string) || undefined,
    stock: search.stock === "low" || search.stock === "out" ? search.stock : undefined,
  }),
});

function UnitPage() {
  const tr = useTr();
  const navigate = useNavigate();
  const { stock, categoryId } = Route.useSearch();
  const { q, setQ, data, isLoading, paginationDetail } = useSearchPagination({
    getEntity: getUnits,
    key: ["units"],
  });
  const all = useAllUnits();

  const setSearch = (patch: Partial<UnitParams>) =>
    navigate({ to: ".", search: (prev: Record<string, unknown>) => ({ ...prev, page: 0, ...patch }) as never });

  // Low/out are worked out from every unit, so that list is filtered here instead of paged by the server.
  const filtered = useMemo(() => {
    if (!stock || !all.data) return null;
    const needle = q.trim().toLowerCase();
    return all.data
      .filter((u) => stockLevel(u) === stock)
      .filter((u) => !needle || `${u.product.name} ${u.name} ${u.product.identifier ?? ""}`.toLowerCase().includes(needle))
      .sort((a, b) => packsOf(a) - packsOf(b));
  }, [stock, all.data, q]);

  return (
    <SectionContent className="mt-0 flex h-full flex-col gap-5 [&>*]:shrink-0">
      <StockSummary units={all.data} filter={stock} onFilter={(f) => setSearch({ stock: f })} />

      <div className="flex flex-wrap items-center gap-3">
        <UnitSearch className="w-full max-w-[400px]" value={q} onChange={setQ} />
        <div className="ml-auto flex gap-2">
          <RestockButton />
          <NewUnitButton />
        </div>
      </div>

      {!stock && <CategoryChips value={categoryId} onChange={(id) => setSearch({ categoryId: id })} />}

      {stock && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">
            {stock === "low" ? tr("Showing items running low") : tr("Showing items out of stock")}
          </span>
          <button type="button" className="font-medium underline underline-offset-4" onClick={() => setSearch({ stock: undefined })}>
            <T>Show all</T>
          </button>
        </div>
      )}

      <div className="-mx-4 lg:-mx-6">
        {filtered ? (
          <UnitList units={filtered} isLoading={all.isLoading} />
        ) : (
          <UnitTable
            isLoading={isLoading}
            units={data?.content.map((u) => convertUnitDtoToUnit(u)) || []}
            paginationDetail={paginationDetail}
          />
        )}
      </div>
    </SectionContent>
  );
}
