import { T } from "@/lib/i18n";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { TypographyH1 } from "@/components/ui/typography/h1";
import { NewSubcategoryButton } from "@/features/subcategory/components/new-subcategory-btn";
import { SubcategorySearch } from "@/features/subcategory/components/subcategory-search";
import { SubcategoryTable } from "@/features/subcategory/components/subcategory-table";
import { useSubcategorySearch } from "@/features/subcategory/hooks/subcategory-search";
import { convertSCDtoToSC } from "@/features/subcategory/utils/convert";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/_protected_layout/_dashboard_layout/inventory/_inventory_layout/subcategories/",
)({
  component: () => <SubcategoryPage />,
});

export function SubcategoryPage() {
  const { q, setQ, data, isLoading } = useSubcategorySearch();

  const subcategories = data?.map((sc) => convertSCDtoToSC(sc)) || [];
  return (
    <>
      <SectionHeader>
        <TypographyH1><T>Subcategory</T></TypographyH1>
      </SectionHeader>
      <SectionContent className="flex flex-col h-full">
        <div className="flex justify-between gap-4">
          <SubcategorySearch className="w-[400px]" value={q} onChange={setQ} />
          <div className="flex flex-row-reverse gap-4">
            <NewSubcategoryButton />
          </div>
        </div>
        <div>
          <div className="-mx-4 mt-4 lg:-mx-6">
              <SubcategoryTable
                isLoading={isLoading}
                subcategories={subcategories}
              />
            </div>
        </div>
      </SectionContent>
    </>
  );
}
