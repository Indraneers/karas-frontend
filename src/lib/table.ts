import {
  CellData,
  ColumnDef,
  columnSizingFeature,
  columnVisibilityFeature,
  createPaginatedRowModel,
  rowPaginationFeature,
  rowSelectionFeature,
  RowData,
  tableFeatures,
} from "@tanstack/react-table";

// Every table in the app shares one feature set so column definitions are
// interchangeable between the plain, paginated and auto-paginated tables.
// Manual (server) pagination skips the paginated row model automatically.
export const appTableFeatures = tableFeatures({
  columnVisibilityFeature,
  columnSizingFeature,
  rowSelectionFeature,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

export type AppTableFeatures = typeof appTableFeatures;

export type AppColumnDef<
  TData extends RowData,
  TValue extends CellData = unknown,
> = ColumnDef<AppTableFeatures, TData, TValue>;
