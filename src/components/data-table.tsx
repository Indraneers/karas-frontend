"use client";
 
import {
  flexRender,
  useTable,
  RowData,
} from "@tanstack/react-table";
import { AppColumnDef, appTableFeatures } from "@/lib/table";
 
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { ScrollArea } from "./ui/scroll-area";
 
interface DataTableProps<TData extends RowData> {
  columns: AppColumnDef<TData>[]
  data: TData[]
}
 
export function DataTable<TData extends RowData>({
  columns,
  data
}: DataTableProps<TData>) {
  const table = useTable({
    data,
    columns,
    features: appTableFeatures,
  });
 
  return (
    <ScrollArea className="shadow-sm border h-full">
      <Table className="bg-surface h-full">
        <TableHeader className="z-10 bg-card rounded-xl">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow className="rounded-xl" key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                return (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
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
              <TableRow
                className="h-12"
                key={row.id}
                data-state={row.getIsSelected() && "selected"}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                No results.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </ScrollArea>
  );
}