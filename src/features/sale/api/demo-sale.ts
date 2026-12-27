import { Page } from "@/types/page";
import { APIQuery } from "@/types/query";
import { DEMO_SAMPLE_STEP, demoSampleSales } from "@/lib/view-mode";
import { SaleResponseDto } from "../types/sale.dto";
import { getSales } from "./sale";

// klube shows 1 in 5 sales, so one backend page of 10 leaves about 2 rows. Each klube
// page covers 5 backend pages instead, for about 10 rows. The backend has no page-size
// option on prod, so they are fetched in parallel. totalElements stays the real total.
export const getDemoSales = async(saleQuery: APIQuery): Promise<Page<SaleResponseDto>> => {
  const first = (saleQuery.page ?? 0) * DEMO_SAMPLE_STEP;
  const pages = await Promise.all(
    Array.from({ length: DEMO_SAMPLE_STEP }, (_, i) =>
      getSales({ ...saleQuery, page: first + i }))
  );
  // a sale added between two requests can shift a row onto the next page: keep one copy
  const rows = new Map(pages.flatMap((p) => p.content).map((s) => [s.id, s]));
  return {
    ...pages[0],
    content: demoSampleSales([...rows.values()]),
    totalPages: Math.ceil(pages[0].totalPages / DEMO_SAMPLE_STEP),
  };
};
