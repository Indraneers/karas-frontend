"use client";

import {
  flexRender,
  useTable,
  RowData,
  OnChangeFn,
  RowSelectionState,
} from "@tanstack/react-table";
import { AppColumnDef, appTableFeatures } from "@/lib/table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "./ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMemo, useState } from "react";
import { T } from "@/lib/i18n";
import { Skeleton } from "./ui/skeleton";
import { PaginationDetail } from "@/types/pagination";
import { ContextOption } from "@/types/context-options";
import { ConfirmDialog, PendingConfirm, RowActionsButton, RowContextMenu } from "@/components/row-context-menu";
import {
  ContextMenu,
  ContextMenuTrigger,
} from "./ui/context-menu";

interface DataTablePaginationProps<TData extends RowData> {
  columns: AppColumnDef<TData>[];
  data: TData[];
  onRowClick?: (data: TData) => void;
  isLoading?: boolean;
  paginationDetail: PaginationDetail;
  rowSelection: RowSelectionState;
  onRowSelectionChange: OnChangeFn<RowSelectionState>;
  contextLabel?: string;
  contextOptions?: ContextOption<TData>[];
  showOutlineStyle?: boolean;
  /** extra quiet controls next to "{n} total" (e.g. the deleted-sales link) */
  footerExtra?: React.ReactNode;
}

export function DataTablePagination<TData extends RowData>({
  columns,
  data,
  onRowClick,
  isLoading,
  paginationDetail,
  rowSelection,
  onRowSelectionChange,
  contextOptions,
  footerExtra,
}: DataTablePaginationProps<TData>) {
  const tableData = useMemo(
    () => (isLoading ? Array(10).fill({}) : data),
    [isLoading, data],
  );

  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  // Row checkboxes were never wired to a bulk action: drop the column everywhere.
  const visibleColumns = useMemo(
    () => columns.filter((c) => c.id !== "select"),
    [columns],
  );

  const tableColumns = useMemo(
    () =>
      isLoading
        ? visibleColumns.map((column) => ({
            ...column,
            cell: () => <Skeleton className="h-6" />,
          }))
        : visibleColumns,
    [isLoading, visibleColumns],
  );

  const table = useTable({
    columns: tableColumns as AppColumnDef<TData>[],
    data: tableData as TData[],
    features: appTableFeatures,
    manualPagination: true,
    pageCount: paginationDetail.pageCount,
    state: {
      pagination: paginationDetail.pagination,
      rowSelection,
    },
    onRowSelectionChange, // Update our state when selection changes
    onPaginationChange: paginationDetail.onPaginationChange,
    defaultColumn: {
      minSize: 0,
      size: 0,
    },
    autoResetPageIndex: false,
    rowCount: paginationDetail.rowCount,
    getRowId: (row) => (row as { id: string }).id,
  });

  return (
    <div className={cn(["grid grid-rows-[1fr_auto] w-full overflow-auto"])}>
      <div className="grid grid-cols-1 pb-2 overflow-auto">
        <Table className="relative">
          <TableHeader className="bg-card">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow className="hover:bg-transparent border-b" key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead
                      className={cn([
                        "h-10 last:pr-4 first:pl-4 text-[13px] font-medium text-muted-foreground whitespace-nowrap",
                      ])}
                      colSpan={header.colSpan}
                      style={{
                        width:
                          header.getSize() !== 0 ? header.getSize() : undefined,
                      }}
                      key={header.id}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <>
                  {contextOptions && (
                    <ContextMenu modal={false}>
                      <ContextMenuTrigger asChild>
                        <TableRow
                          className={cn([
                            onRowClick && "cursor-pointer",
                            "cursor-pointer hover:bg-background",
                          ])}
                          onClick={() =>
                            onRowClick && !isLoading && onRowClick(row.original)
                          }
                          key={row.id}
                          data-state={row.getIsSelected() && "selected"}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <TableCell
                              className="h-14 px-2 last:pr-4 first:pl-4 whitespace-nowrap"
                              style={{
                                width:
                                  cell.column.getSize() !== 0
                                    ? cell.column.getSize()
                                    : undefined,
                              }}
                              key={cell.id}
                            >
                              {isLoading ? (
                                <Skeleton className="h-6" />
                              ) : (
                                cell.column.id === "actions" ? (
                                  <RowActionsButton
                                    row={row.original as TData}
                                    options={contextOptions}
                                    onConfirm={setPendingConfirm}
                                  />
                                ) : (
                                  flexRender(
                                    cell.column.columnDef.cell,
                                    cell.getContext(),
                                  )
                                )
                              )}
                            </TableCell>
                          ))}
                        </TableRow>
                      </ContextMenuTrigger>
                      <RowContextMenu
                        row={row.original as TData}
                        options={contextOptions}
                        onConfirm={setPendingConfirm}
                      />
                    </ContextMenu>
                  )}
                  {!contextOptions && (
                    <TableRow
                      className={cn([
                        onRowClick && "cursor-pointer",
                        "hover:bg-background cursor-pointer",
                      ])}
                      onClick={() =>
                        onRowClick && !isLoading && onRowClick(row.original)
                      }
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          className="h-14 px-2 last:pr-4 first:pl-4 whitespace-nowrap"
                          style={{
                            width:
                              cell.column.getSize() !== 0
                                ? cell.column.getSize()
                                : undefined,
                          }}
                          key={cell.id}
                        >
                          {isLoading ? (
                            <Skeleton className="h-6" />
                          ) : (
                            flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  )}
                </>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  <T>{isLoading ? "Loading..." : "No results."}</T>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <ConfirmDialog pending={pendingConfirm} onClose={() => setPendingConfirm(null)} />

      <div className="flex justify-end items-center pt-4">
        <div className="flex-1 text-muted-foreground text-sm tabular-nums">
          <T vars={{ n: paginationDetail.rowCount.toLocaleString() }}>{"{n} total"}</T>
          {footerExtra}
        </div>
        <div className="flex items-center space-x-2">
          <span className="mr-4 text-muted-foreground text-sm">
            <T vars={{ page: paginationDetail.pagination.pageIndex + 1, pages: paginationDetail.pageCount }}>{"Page {page} of {pages}"}</T>
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage() || isLoading}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage() || isLoading}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}

interface DataTableAutoPaginationProps<TData extends RowData> {
  columns: AppColumnDef<TData>[];
  data: TData[];
  onRowClick?: (data: TData) => void;
  isLoading?: boolean;
  contextLabel?: string;
  contextOptions?: ContextOption<TData>[];
}

export function DataTableAutoPagination<TData extends RowData>({
  columns,
  data,
  onRowClick,
  isLoading,
  contextOptions,
}: DataTableAutoPaginationProps<TData>) {
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const tableData = useMemo(
    () => (isLoading ? Array(10).fill({}) : data),
    [isLoading, data],
  );

  const tableColumns = useMemo(
    () =>
      isLoading
        ? columns.map((column) => ({
            ...column,
            cell: () => <Skeleton className="h-6" />,
          }))
        : columns,
    [isLoading, columns],
  );

  const table = useTable({
    columns: tableColumns as AppColumnDef<TData>[],
    data: tableData as TData[],
    features: appTableFeatures,
    defaultColumn: {
      minSize: 0,
      size: 10,
    },
    autoResetPageIndex: false,
    getRowId: (row) => (row as { id: string }).id,
  });

  return (
    <div>
      <div className="grid grid-cols-1 overflow-auto">
        <Table>
          <TableHeader className="bg-muted border-b-0">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead
                      className={cn([
                        "last:pr-4 first:pl-4 font-semibold text-foreground whitespace-nowrap",
                        headerGroup.headers[0].id === header.id &&
                          "rounded-l-md",
                        headerGroup.headers[headerGroup.headers.length - 1]
                          .id === header.id && "rounded-r-md",
                      ])}
                      colSpan={header.colSpan}
                      style={{
                        width:
                          header.getSize() !== 0 ? header.getSize() : undefined,
                      }}
                      key={header.id}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <tr>
            <td></td>
          </tr>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <>
                  {contextOptions && (
                    <ContextMenu>
                      <ContextMenuTrigger asChild>
                        <TableRow
                          className={cn([onRowClick && "cursor-pointer"])}
                          onClick={() =>
                            onRowClick && !isLoading && onRowClick(row.original)
                          }
                          key={row.id}
                          data-state={row.getIsSelected() && "selected"}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <TableCell
                              className="h-14 px-2 last:pr-4 first:pl-4 whitespace-nowrap"
                              style={{
                                width:
                                  cell.column.getSize() !== 0
                                    ? cell.column.getSize()
                                    : undefined,
                              }}
                              key={cell.id}
                            >
                              {isLoading ? (
                                <Skeleton className="h-6" />
                              ) : (
                                cell.column.id === "actions" ? (
                                  <RowActionsButton
                                    row={row.original as TData}
                                    options={contextOptions}
                                    onConfirm={setPendingConfirm}
                                  />
                                ) : (
                                  flexRender(
                                    cell.column.columnDef.cell,
                                    cell.getContext(),
                                  )
                                )
                              )}
                            </TableCell>
                          ))}
                        </TableRow>
                      </ContextMenuTrigger>
                      <RowContextMenu
                        row={row.original as TData}
                        options={contextOptions}
                        onConfirm={setPendingConfirm}
                      />
                    </ContextMenu>
                  )}
                  {!contextOptions && (
                    <TableRow
                      className={cn([
                        onRowClick && "cursor-pointer",
                        "hover:bg-accent/10 cursor-pointer h-6",
                      ])}
                      onClick={() =>
                        onRowClick && !isLoading && onRowClick(row.original)
                      }
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          className="h-14 px-2 last:pr-4 first:pl-4 whitespace-nowrap"
                          style={{
                            width:
                              cell.column.getSize() !== 0
                                ? cell.column.getSize()
                                : undefined,
                          }}
                          key={cell.id}
                        >
                          {isLoading ? (
                            <Skeleton className="h-6" />
                          ) : (
                            flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  )}
                </>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  <T>{isLoading ? "Loading..." : "No results."}</T>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex justify-end items-center px-4 py-2 pt-4">
        <div className="flex-1 text-muted-foreground text-sm">
          <T vars={{ n: table.getSelectedRowModel().rows.length, total: table.getRowCount() }}>{"{n} of {total} row(s) selected."}</T>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage() || isLoading}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage() || isLoading}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <ConfirmDialog pending={pendingConfirm} onClose={() => setPendingConfirm(null)} />
    </div>
  );
}
