import { DataTablePagination } from "@/components/data-table-pagination";
import { Section } from "@/components/section";
import { SectionContent } from "@/components/section-content";
import { SectionHeader } from "@/components/section-header";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TypographyH1 } from "@/components/ui/typography/h1";
import { getAuditsHOF } from "@/features/audit/api/audit";
import { columns } from "@/features/audit/components/audit-table/columns";
import { AuditServiceEnum } from "@/features/audit/types/AuditServiceEnum";
import { useSearchPagination } from "@/hooks/use-search-pagination";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { RowSelectionState } from "@tanstack/react-table";
import { redirect } from "@tanstack/react-router";
import { showAudit } from "@/lib/view-mode";

export const Route = createFileRoute(
  "/_protected_layout/_dashboard_layout/audit/",
)({
  beforeLoad: () => {
    if (!showAudit) {
      throw redirect({ to: "/" });
    }
  },
  component: () => <AuditPage />,
});

const auditServices = [
  {
    content: "Sale",
    value: AuditServiceEnum.SALE,
  },
  {
    content: "Customer",
    value: AuditServiceEnum.CUSTOMER,
  },
  {
    content: "Vehicle",
    value: AuditServiceEnum.VEHICLE,
  },
  {
    content: "Category",
    value: AuditServiceEnum.CATEGORY,
  },
  {
    content: "Subcategory",
    value: AuditServiceEnum.SUBCATEGORY,
  },
  {
    content: "Product",
    value: AuditServiceEnum.PRODUCT,
  },
  {
    content: "Unit",
    value: AuditServiceEnum.UNIT,
  },
];

export function AuditPage() {
  const navigate = useNavigate();
  const [auditService, setAuditService] = useState<AuditServiceEnum>(
    AuditServiceEnum.SALE,
  );
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const getAudits = useMemo(
    () => getAuditsHOF(auditService || AuditServiceEnum.SALE),
    [auditService],
  );

  const { data, isLoading, paginationDetail } = useSearchPagination({
    key: ["audits", auditService || ""],
    getEntity: getAudits,
    enabled: !!auditService,
  });

  return (
    <Section>
      <SectionHeader>
        <TypographyH1>Audit</TypographyH1>
      </SectionHeader>
      <SectionContent>
        <div>
          <Select
            value={auditService}
            onValueChange={(service: AuditServiceEnum) =>
              setAuditService(service)
            }
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select Audit" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Audit Services</SelectLabel>
                {auditServices.map((aS) => (
                  <SelectItem
                    className="cursor-pointer"
                    key={aS.value}
                    value={aS.value}
                  >
                    {aS.content}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <Card className="mt-4">
          <CardContent className="mt-4">
            <DataTablePagination
              columns={columns}
              data={auditService ? data?.content || [] : []}
              isLoading={isLoading}
              paginationDetail={paginationDetail}
              rowSelection={rowSelection}
              onRowSelectionChange={setRowSelection}
              onRowClick={(audit) => navigate({ to: "/audit/" + audit.id })}
            />
          </CardContent>
        </Card>
      </SectionContent>
    </Section>
  );
}
