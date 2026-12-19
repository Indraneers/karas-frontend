import { request } from "@/lib/request";
import { Report, ReportKind, ReportQuery } from "../types/report";

export const getReport = (kind: ReportKind, q: ReportQuery): Promise<Report> =>
  request({
    url: `/reports/${ kind }`,
    method: "GET",
    params: {
      from: q.from,
      to: q.to,
      bucket: q.bucket,
      categoryId: q.categoryId,
      subcategoryId: q.subcategoryId,
      productId: q.productId,
      unitId: q.unitId
    }
  });
