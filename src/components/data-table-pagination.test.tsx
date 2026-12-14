import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { PaginationState, RowSelectionState } from "@tanstack/react-table";
import { columns as customerColumns } from "@/features/customer/components/customer-table/columns";
import { Customer } from "@/features/customer/types/customer";
import { DataTableAutoPagination, DataTablePagination } from "./data-table-pagination";

const columns = customerColumns.filter((c) => c.id !== "actions");

function makeCustomers(count: number, offset = 0): Customer[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `c-${ i + offset }`,
    name: `Customer ${ i + offset }`,
    contact: `0${ i + offset }`,
    address: "Phnom Penh",
    note: "",
  }));
}

function ServerTable({
  data,
  rowCount,
  onPaginationChange,
  isLoading = false,
}: {
  data: Customer[];
  rowCount: number;
  onPaginationChange?: (p: PaginationState) => void;
  isLoading?: boolean;
}) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  return (
    <DataTablePagination
      columns={columns}
      data={data}
      isLoading={isLoading}
      rowSelection={rowSelection}
      onRowSelectionChange={setRowSelection}
      paginationDetail={{
        pagination,
        pageCount: Math.ceil(rowCount / 10),
        rowCount,
        onPaginationChange: (updater) => {
          const next = typeof updater === "function" ? updater(pagination) : updater;
          setPagination(next);
          onPaginationChange?.(next);
        },
      }}
    />
  );
}

const bodyRows = () => screen.getAllByRole("row").filter((r) => within(r).queryByRole("checkbox", { name: "Select row" }));

describe("DataTablePagination (server-side pages)", () => {
  it("renders headers and one row per record of the current page", () => {
    render(<ServerTable data={makeCustomers(3)} rowCount={3} />);

    expect(screen.getByText("Customer Name")).toBeInTheDocument();
    expect(screen.getByText("Phone Number")).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(3);
    expect(screen.getByText("Customer 2")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
  });

  it("selects single rows and all rows of the page", async () => {
    const user = userEvent.setup();
    render(<ServerTable data={makeCustomers(3)} rowCount={25} />);

    await user.click(within(bodyRows()[1]).getByRole("checkbox"));
    expect(screen.getByText("1 of 25 row(s) selected.")).toBeInTheDocument();
    expect(bodyRows()[1]).toHaveAttribute("data-state", "selected");

    await user.click(screen.getByRole("checkbox", { name: "Select all" }));
    expect(screen.getByText("3 of 25 row(s) selected.")).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "Select all" }));
    expect(screen.getByText("0 of 25 row(s) selected.")).toBeInTheDocument();
  });

  it("asks the server for the next page instead of slicing locally", async () => {
    const user = userEvent.setup();
    const onPaginationChange = vi.fn();
    render(<ServerTable data={makeCustomers(10)} rowCount={25} onPaginationChange={onPaginationChange} />);

    expect(bodyRows()).toHaveLength(10);
    const [previous, next] = screen.getAllByRole("button");
    expect(previous).toBeDisabled();

    await user.click(next);

    expect(onPaginationChange).toHaveBeenLastCalledWith({ pageIndex: 1, pageSize: 10 });
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
  });

  it("shows placeholder rows while loading", () => {
    render(<ServerTable data={[]} rowCount={0} isLoading />);
    expect(screen.queryByText("No results.")).not.toBeInTheDocument();
    expect(screen.getAllByRole("row").length).toBeGreaterThan(10);
  });

  it("shows an empty state", () => {
    render(<ServerTable data={[]} rowCount={0} />);
    expect(screen.getByText("No results.")).toBeInTheDocument();
  });
});

describe("DataTableAutoPagination (client-side pages)", () => {
  it("slices data into pages of 10 and pages forward", async () => {
    const user = userEvent.setup();
    render(<DataTableAutoPagination columns={columns} data={makeCustomers(15)} />);

    expect(screen.getByText("Customer 9")).toBeInTheDocument();
    expect(screen.queryByText("Customer 10")).not.toBeInTheDocument();

    const buttons = screen.getAllByRole("button");
    await user.click(buttons[buttons.length - 1]);

    expect(screen.getByText("Customer 14")).toBeInTheDocument();
    expect(screen.queryByText("Customer 0")).not.toBeInTheDocument();
  });
});
