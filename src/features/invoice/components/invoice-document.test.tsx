import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import {
  makeAppConfig,
  makeCustomer,
  makeMaintenanceService,
  makeProduct,
  makeSaleResponseDto,
  makeService,
  makeUnitResponseDto,
  makeVehicle,
} from "@/test/fixtures";
import { PaymentType, StatusEnum } from "@/features/sale/types/sale";
import { SaleResponseDto } from "@/features/sale/types/sale.dto";
import { ItemResponseDto } from "@/features/sale/types/item.dto";
import { MaintenanceService } from "@/features/maintenance/types/maintenance-service";
import { InvoiceDocument } from "./invoice-document";

// Dates on the invoice are formatted in local time: pin it (unstubbed after each test).
beforeEach(() => {
  vi.stubEnv("TZ", "UTC");
});

const config = makeAppConfig();

function renderInvoice(overrides: Partial<SaleResponseDto> = {}) {
  return render(<InvoiceDocument sale={makeSaleResponseDto(overrides)} config={config} />);
}

function item(overrides: Partial<ItemResponseDto> = {}): ItemResponseDto {
  return { id: "item-1", price: 1250, discount: 0, quantity: 1000, unit: makeUnitResponseDto(), ...overrides };
}

function maintenance(services: MaintenanceService[]) {
  return {
    id: "m-1",
    createdAt: "2026-01-15T09:00:00.000Z",
    saleId: "sale-1",
    vehicleId: "vehicle-1",
    mileage: 0,
    note: "",
    services,
  };
}

const bodyRows = () => {
  const [, tbody] = screen.getAllByRole("rowgroup");
  return within(tbody).getAllByRole("row");
};
const cells = (row: HTMLElement) => within(row).getAllByRole("cell").map((c) => c.textContent);

/** The value next to a bilingual label (Fact rows and total rows). */
function valueOf(label: string) {
  const row = screen.getByText(label).parentElement!.parentElement!;
  return row.lastElementChild!.textContent;
}

describe("InvoiceDocument: letterhead", () => {
  it("shows both branch names, both addresses, the phones and the invoice id", () => {
    renderInvoice({ id: "INV-0042" });

    expect(screen.getAllByText("Karas Auto Service").length).toBeGreaterThan(0);
    expect(screen.getByText("ការ៉ាស់ សេវាកម្មរថយន្ត")).toBeInTheDocument();
    expect(screen.getByText("12 Street 271, Phnom Penh")).toBeInTheDocument();
    expect(screen.getByText("ផ្លូវ ២៧១ ភ្នំពេញ")).toBeInTheDocument();
    // empty phone numbers are dropped
    expect(screen.getByText("012 345 678 · 098 765 432")).toBeInTheDocument();
    // in the header box and the footer
    expect(screen.getAllByText("INV-0042")).toHaveLength(2);
    expect(screen.getByText("Invoice")).toBeInTheDocument();
  });

  it("uses the signed logo URL when there is one", () => {
    render(<InvoiceDocument sale={makeSaleResponseDto()} config={makeAppConfig({ logoUrl: "https://cdn.test/logo.png" })} />);
    expect(screen.getByAltText("Logo")).toHaveAttribute("src", "https://cdn.test/logo.png");
  });
});

describe("InvoiceDocument: status strip", () => {
  it("a paid sale is tagged Paid", () => {
    renderInvoice({ status: StatusEnum.PAID, paymentType: PaymentType.CASH });
    expect(screen.getByText("Paid")).toBeInTheDocument();
    expect(screen.queryByText(/^Held/)).not.toBeInTheDocument();
    expect(screen.getByText("Cash")).toBeInTheDocument();
  });

  it("a held sale with money owing is tagged Held · owes", () => {
    renderInvoice({ status: StatusEnum.HOLD, paidAmount: 0 });
    expect(screen.getByText("Held · owes")).toBeInTheDocument();
  });

  it("a held sale paid in full is tagged Held", () => {
    renderInvoice({ status: StatusEnum.HOLD, paidAmount: 999999 });
    expect(screen.getByText("Held")).toBeInTheDocument();
    expect(screen.queryByText("Held · owes")).not.toBeInTheDocument();
  });

  it("shows Bank for bank payments, Cash otherwise", () => {
    const { unmount } = renderInvoice({ paymentType: PaymentType.BANK });
    expect(screen.getByText("Bank")).toBeInTheDocument();
    unmount();

    renderInvoice({ paymentType: PaymentType.NONE });
    expect(screen.getByText("Cash")).toBeInTheDocument();
  });

  it("shows Pay by only on a held sale", () => {
    const { unmount } = renderInvoice({ status: StatusEnum.HOLD, dueAt: "2026-02-01T10:00:00.000Z" });
    expect(screen.getByText("Pay by")).toBeInTheDocument();
    expect(screen.getByText("1 Feb 2026")).toBeInTheDocument();
    unmount();

    renderInvoice({ status: StatusEnum.PAID, dueAt: "2026-02-01T10:00:00.000Z" });
    expect(screen.queryByText("Pay by")).not.toBeInTheDocument();
    expect(screen.queryByText("1 Feb 2026")).not.toBeInTheDocument();
  });

  it("shows the date and the cashier's username", () => {
    renderInvoice({ createdAt: "2026-01-15T09:05:00.000Z", user: { id: "u", username: "sophea" } });
    expect(screen.getByText("15 Jan 2026, 9:05 AM")).toBeInTheDocument();
    expect(screen.getByText("sophea")).toBeInTheDocument();
  });
});

describe("InvoiceDocument: billed to", () => {
  it("shows the customer's name, phone and address", () => {
    renderInvoice({ customer: makeCustomer({ name: "Dara Sok", contact: "011 222 333", address: "Siem Reap" }) });
    expect(valueOf("Name")).toBe("Dara Sok");
    expect(valueOf("Phone")).toBe("011 222 333");
    expect(valueOf("Address")).toBe("Siem Reap");
  });

  it.each(["", "-", "  "])("shows Walk-in when the name is %j", (name) => {
    renderInvoice({ customer: makeCustomer({ name, contact: "-", address: "" }) });
    expect(valueOf("Name")).toBe("Walk-in");
    expect(valueOf("Phone")).toBe("—");
    expect(valueOf("Address")).toBe("—");
  });
});

describe("InvoiceDocument: vehicle", () => {
  it("shows make and model and the plate", () => {
    renderInvoice({ vehicle: makeVehicle({ plateNumber: "2BC-4567", makeAndModel: "Toyota Camry" }) });
    expect(valueOf("Plate")).toBe("2BC-4567");
    expect(valueOf("Make and model")).toBe("Toyota Camry");
  });

  it("prefers the sale's odometer over the vehicle's", () => {
    renderInvoice({ mileage: 15500, vehicle: makeVehicle({ mileage: 12000 }) });
    expect(valueOf("Odometer")).toBe(`${(15500).toLocaleString()} km`);
  });

  it("falls back to the vehicle's mileage when the sale has none", () => {
    renderInvoice({ mileage: null, vehicle: makeVehicle({ mileage: 12000 }) });
    expect(valueOf("Odometer")).toBe(`${(12000).toLocaleString()} km`);
  });

  it("shows a dash when no odometer is known", () => {
    renderInvoice({ mileage: undefined, vehicle: makeVehicle({ mileage: 0 }) });
    expect(valueOf("Odometer")).toBe("—");
  });

  it("shows VIN · engine no. when both are present", () => {
    renderInvoice({ vehicle: makeVehicle({ vinNo: "VIN999", engineNo: "ENG777" }) });
    expect(valueOf("VIN · engine no.")).toBe("VIN999 · ENG777");
  });

  it("shows just the one that is present", () => {
    renderInvoice({ vehicle: makeVehicle({ vinNo: "-", engineNo: "ENG777" }) });
    expect(valueOf("VIN · engine no.")).toBe("ENG777");
  });

  it("drops the VIN · engine no. row when neither is present", () => {
    renderInvoice({ vehicle: makeVehicle({ vinNo: "-", engineNo: "" , plateNumber: "-", makeAndModel: "-" }) });
    expect(screen.queryByText("VIN · engine no.")).not.toBeInTheDocument();
    expect(valueOf("Plate")).toBe("—");
    expect(valueOf("Make and model")).toBe("—");
  });
});

describe("InvoiceDocument: lines", () => {
  it("lists each item with number, name, unit, qty, price, off and amount", () => {
    renderInvoice({
      items: [item({ id: "a", price: 1250, discount: 50, quantity: 2000 })],
    });

    const [row] = bodyRows();
    expect(cells(row)).toEqual(["1", "Engine Oil 10W-40Bottle · EO-1040", "2", "$12.50", "−$0.50", "$24.00"]);
  });

  it("hides the Off column when no line has a discount", () => {
    renderInvoice({ items: [item({ id: "a", discount: 0, quantity: 3000 })] });

    expect(screen.queryByText("Off")).not.toBeInTheDocument();
    expect(cells(bodyRows()[0])).toEqual(["1", "Engine Oil 10W-40Bottle · EO-1040", "3", "$12.50", "$37.50"]);
  });

  it("shows the Off column with a dash on undiscounted lines when any line has one", () => {
    renderInvoice({
      items: [
        item({ id: "a", discount: 0, quantity: 1000 }),
        item({ id: "b", discount: 250, quantity: 1000, unit: makeUnitResponseDto({ id: "u2", name: "Pack" }) }),
      ],
    });

    expect(screen.getByText("Off")).toBeInTheDocument();
    const [a, b] = bodyRows();
    expect(cells(a)[4]).toBe("—");
    expect(cells(b)[4]).toBe("−$2.50");
  });

  it("a discounted service alone also brings the Off column", () => {
    renderInvoice({
      items: [],
      maintenance: maintenance([makeMaintenanceService({ service: makeService({ id: "s1", name: "Brake job", price: 2000 }), discount: 500 })]),
    });
    expect(screen.getByText("Off")).toBeInTheDocument();
  });

  it("shows variable products by litre with a per-litre price", () => {
    const bulk = makeUnitResponseDto({
      id: "can",
      name: "4 L can",
      toBaseUnit: 4000,
      product: makeProduct({ id: "bulk", name: "Bulk 15W-40", identifier: "", variable: true, baseUnit: "L" }),
    });
    renderInvoice({ items: [item({ id: "a", unit: bulk, price: 637.5, discount: 0, quantity: 4000 })] });

    // unit name is not shown for variable products; the price rounds for display, the amount rounds once
    expect(cells(bodyRows()[0])).toEqual(["1", "Bulk 15W-40", "4 L", "$6.38 /L", "$25.50"]);
  });

  it("collates the same variable product at the same price into one line", () => {
    const product = makeProduct({ id: "bulk", name: "Bulk 15W-40", identifier: "", variable: true, baseUnit: "L" });
    const can = makeUnitResponseDto({ id: "can", toBaseUnit: 4000, product });
    const litre = makeUnitResponseDto({ id: "litre", toBaseUnit: 1000, product });
    renderInvoice({
      items: [
        item({ id: "a", unit: can, price: 600, quantity: 4000 }),
        item({ id: "b", unit: litre, price: 600, quantity: 1500 }),
        item({ id: "c", unit: litre, price: 650, quantity: 1000 }),
      ],
    });

    const rows = bodyRows();
    expect(rows).toHaveLength(2);
    expect(cells(rows[0])).toEqual(["1", "Bulk 15W-40", "5.5 L", "$6.00 /L", "$33.00"]);
    expect(cells(rows[1])).toEqual(["2", "Bulk 15W-40", "1 L", "$6.50 /L", "$6.50"]);
  });

  it("does not collate discrete products", () => {
    renderInvoice({ items: [item({ id: "a" }), item({ id: "b" })] });
    expect(bodyRows()).toHaveLength(2);
  });

  it("lists services under a Services heading only when there are any, numbered after items", () => {
    renderInvoice({
      items: [item({ id: "a" })],
      maintenance: maintenance([
        makeMaintenanceService({ service: makeService({ id: "s1", name: "Oil change labour", price: 500 }) }),
        makeMaintenanceService({ service: makeService({ id: "s2", name: "Brake check", price: 800 }) }),
      ]),
    });

    expect(screen.getByText("Services")).toBeInTheDocument();
    const rows = bodyRows();
    expect(rows).toHaveLength(4);
    expect(cells(rows[2])).toEqual(["2", "Oil change labour", "1", "$5.00", "$5.00"]);
    expect(cells(rows[3])).toEqual(["3", "Brake check", "1", "$8.00", "$8.00"]);
  });

  it("has no Services heading without services", () => {
    renderInvoice({ items: [item()], maintenance: undefined });
    expect(screen.queryByText("Services")).not.toBeInTheDocument();
  });

  it("says No items when there is nothing", () => {
    renderInvoice({ items: [], maintenance: undefined, discount: 0 });
    expect(screen.getByText("No items")).toBeInTheDocument();
  });
});

describe("InvoiceDocument: totals", () => {
  it("shows subtotal, the sale discount and the total", () => {
    renderInvoice({
      status: StatusEnum.PAID,
      discount: 300,
      items: [item({ price: 1250, discount: 50, quantity: 2000 })],
      maintenance: maintenance([makeMaintenanceService({ service: makeService({ id: "s1", price: 500 }) })]),
    });

    expect(valueOf("Subtotal")).toBe("$29.00");
    expect(valueOf("Discount")).toBe("−$3.00");
    expect(valueOf("Total")).toBe("$26.00");
  });

  it("drops the discount row when there is no sale discount", () => {
    renderInvoice({ discount: 0, items: [item({ quantity: 2000 })] });
    expect(screen.queryByText("Discount")).not.toBeInTheDocument();
    expect(valueOf("Total")).toBe("$25.00");
  });

  it("a paid sale has no Paid / Balance due rows", () => {
    renderInvoice({ status: StatusEnum.PAID, paidAmount: 0 });
    expect(screen.queryByText("Balance due")).not.toBeInTheDocument();
    // "Paid" appears only as the status tag
    expect(screen.getAllByText("Paid")).toHaveLength(1);
  });

  it("a held sale shows what was paid and the balance due", () => {
    renderInvoice({
      status: StatusEnum.HOLD,
      discount: 0,
      paidAmount: 1000,
      items: [item({ price: 1250, quantity: 2000 })],
    });

    expect(valueOf("Total")).toBe("$25.00");
    expect(valueOf("Balance due")).toBe("$15.00");
    const paidRow = screen.getAllByText("Paid").find((el) => el.closest("section"))!;
    expect(paidRow.parentElement!.parentElement!.lastElementChild!.textContent).toBe("$10.00");
  });

  it("a held sale with nothing paid owes the whole total", () => {
    renderInvoice({ status: StatusEnum.HOLD, discount: 0, paidAmount: undefined, items: [item({ quantity: 2000 })] });
    expect(valueOf("Balance due")).toBe("$25.00");
  });

  it("caps what was paid at the total", () => {
    renderInvoice({ status: StatusEnum.HOLD, discount: 0, paidAmount: 999999, items: [item({ quantity: 2000 })] });
    expect(valueOf("Balance due")).toBe("$0.00");
    const paidRow = screen.getAllByText("Paid").find((el) => el.closest("section"))!;
    expect(paidRow.parentElement!.parentElement!.lastElementChild!.textContent).toBe("$25.00");
  });
});

describe("InvoiceDocument: signatures", () => {
  it("has the three signature lines", () => {
    renderInvoice();
    for (const [en, kh] of [["Salesperson", "អ្នកលក់"], ["Mechanic", "ជាងជួសជុល"], ["Customer", "អតិថិជន"]]) {
      const label = screen.getByText(en);
      expect(label.closest("footer")).not.toBeNull();
      expect(label.nextElementSibling).toHaveTextContent(kh);
    }
  });
});

describe("InvoiceDocument: multi-page printing", () => {
  const many = (n: number) =>
    Array.from({ length: n }, (_, i) =>
      item({ id: `line-${i}`, unit: makeUnitResponseDto({ id: `unit-${i}`, name: `Pack ${i + 1}` }) })
    );

  it("prints every line of a long sale, numbered in order", () => {
    renderInvoice({ items: many(60) });

    const rows = bodyRows();
    expect(rows).toHaveLength(60);
    expect(cells(rows[0])[0]).toBe("1");
    expect(cells(rows[59])[0]).toBe("60");
  });

  it("has the letterhead, parties and signatures once, however long the sale", () => {
    const { container } = renderInvoice({ items: many(60) });

    expect(container.querySelectorAll("[data-invoice-letterhead]")).toHaveLength(1);
    expect(screen.getAllByText("Invoice")).toHaveLength(1);
    expect(screen.getAllByText("Billed to")).toHaveLength(1);
    expect(screen.getAllByText("Salesperson")).toHaveLength(1);
    expect(container.querySelectorAll("table")).toHaveLength(1);
  });

  it("does not repeat the column titles on later pages", () => {
    const { container } = renderInvoice({ items: many(60) });

    const thead = container.querySelector("[data-invoice-lines] thead")!;
    expect(thead).toHaveAttribute("data-repeat", "none");
    // browsers repeat a table-header-group on every page; a row group prints once
    expect(thead.className).toContain("[display:table-row-group]");
  });

  it("never splits a line, the totals or the signatures across a page break", () => {
    renderInvoice({
      items: many(30),
      maintenance: maintenance([makeMaintenanceService({ service: makeService({ id: "svc-1", name: "Oil change" }) })]),
    });

    for (const row of bodyRows().filter((r) => r.querySelectorAll("td").length > 1)) {
      expect(row.className).toContain("[break-inside:avoid]");
    }
    expect(screen.getByText("Subtotal").closest("section")!.className).toContain("[break-inside:avoid]");
    expect(screen.getByText("Salesperson").closest("footer")!.className).toContain("[break-inside:avoid]");
  });

  it("is not clipped to one sheet: the page grows with its content", () => {
    const { container } = renderInvoice({ items: many(60) });
    const page = container.querySelector("[data-invoice]")!;

    expect(page.className).toContain("a4-page");
    expect(page.className).not.toMatch(/\b(h-\[|max-h-|overflow-hidden|overflow-clip)/);
  });
});
