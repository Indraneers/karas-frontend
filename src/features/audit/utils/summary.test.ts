import { describe, expect, it } from "vitest";
import { auditRef, changeText, summarizeAudit } from "./summary";
import type { AuditDTO } from "../types/AuditDTO";
import { HttpMethod } from "../types/AuditDTO";
import { AuditServiceEnum } from "../types/AuditServiceEnum";

const user = { id: "u", username: "local" };
const product = { id: "p1", name: "ATF DEX III", subcategoryId: "s1", unitCount: 1, baseUnit: "", variable: false };
const oil = { id: "p2", name: "BIG BIKE", subcategoryId: "s2", unitCount: 5, baseUnit: "L", variable: true };
const item = (id: string, unit: object, price: number, quantity: number) => ({ id, price, quantity, discount: 0, unit, stockUnit: null });
const set = { id: "unit-set", name: "SET", toBaseUnit: 1000, product };
const litre = { id: "unit-l", name: "Liter", toBaseUnit: 1000, product: oil };

const sale = (over: object) => ({
  id: "GR-00000004",
  createdAt: "2026-12-18T06:07:11.555926Z",
  updatedAt: "2026-12-18T06:07:11.558687Z",
  dueAt: "2026-12-24T17:00:00Z",
  discount: 0,
  items: [item("i1", set, 22000, 1000)],
  maintenance: null,
  user,
  customer: { id: "c1", name: "Dara", note: "", address: "", contact: "0987" },
  vehicle: { id: "v1", plateNumber: "1B-5678", makeAndModel: "Honda Dream", vehicleType: "MOTORBIKE" },
  status: "HOLD",
  paymentType: "CASH",
  mileage: null,
  paidAmount: 0,
  ...over,
});

function audit(over: Partial<AuditDTO>): AuditDTO {
  return {
    id: "a1",
    timestamp: new Date("2026-12-18T06:14:36Z"),
    name: "Sale Paid",
    resourceName: "Dara - Honda Dream (1B-5678)",
    service: AuditServiceEnum.SALE,
    httpMethod: HttpMethod.PUT,
    requestUrl: "/sales/GR-00000004",
    oldValue: null,
    newValue: null,
    user,
    ...over,
  };
}

describe("summarizeAudit", () => {
  it("reads a sale marked paid as status and money changes, not raw JSON", () => {
    const s = summarizeAudit(
      audit({
        oldValue: JSON.stringify(sale({ paidAmount: 10050 })),
        // the backend re-creates items on save: new ids, same units
        newValue: JSON.stringify(sale({ status: "PAID", paidAmount: 0, updatedAt: "2026-12-18T06:14:36Z", items: [item("i9", set, 22000, 1000)] })),
      }),
    );
    expect(s.verb).toBe("paid");
    expect(s.kind).toBe("Sale");
    expect(s.ref).toBe("GR-00000004");
    expect(s.link).toBe("/sales/GR-00000004");
    expect(s.changes).toEqual([
      { field: "Status", before: "Held", after: "Paid" },
    ]);
    expect(changeText(s.changes[0])).toBe("Status Held → Paid");
  });

  it("lists item price, quantity, added and removed lines and the new total", () => {
    const s = summarizeAudit(
      audit({
        name: "Sale Updated",
        oldValue: JSON.stringify(sale({ items: [item("i1", set, 1500, 1000), item("i2", litre, 580, 1000)] })),
        newValue: JSON.stringify(sale({ items: [item("i3", set, 1800, 2000)] })),
      }),
    );
    expect(s.verb).toBe("edited");
    expect(s.changes).toEqual([
      { field: "Quantity", subject: "ATF DEX III · SET", before: "× 1", after: "× 2" },
      { field: "Price", subject: "ATF DEX III · SET", before: "$15.00", after: "$18.00" },
      { field: "Item removed", subject: "BIG BIKE", before: "1 L" },
      { field: "Total", before: "$20.80", after: "$36.00" },
    ]);
    expect(changeText(s.changes[1])).toBe("ATF DEX III · SET · Price $15.00 → $18.00");
  });

  it("takes a new sale's invoice number from the saved value", () => {
    const a = audit({ name: "Sale Creation", httpMethod: HttpMethod.POST, requestUrl: "/sales", newValue: JSON.stringify(sale({ id: "GR-00000007", status: "PAID" })) });
    expect(auditRef(a)).toBe("GR-00000007");
    const s = summarizeAudit(a);
    expect(s.verb).toBe("created");
    expect(s.link).toBe("/sales/GR-00000007");
    // a paid sale has no pay-by date, and $0 discounts are left out
    expect(s.changes.map((c) => c.field)).toEqual(["Status", "Payment", "Customer", "Vehicle", "Item", "Total"]);
    expect(s.changes.find((c) => c.field === "Vehicle")?.after).toBe("Honda Dream (1B-5678)");
    expect(s.changes.find((c) => c.field === "Total")?.after).toBe("$220.00");
  });

  it("shows a deleted sale's facts without a link", () => {
    const s = summarizeAudit(audit({ name: "Sale Deletion", httpMethod: HttpMethod.DELETE, requestUrl: "/sales/GR-00000002", oldValue: JSON.stringify(sale({ id: "GR-00000002" })) }));
    expect(s.verb).toBe("deleted");
    expect(s.ref).toBe("GR-00000002");
    expect(s.link).toBeUndefined();
    expect(s.changes[0]).toEqual({ field: "Status", before: "Held" });
    expect(s.changes.some((c) => c.field === "Pay by")).toBe(true);
  });

  it("hides UUIDs, id fields and timestamps, and labels plain fields", () => {
    const before = { id: "9d6f768b-2ac3-4a36-bf77-97897ec6cf5c", name: "Sokha", contact: "012", subcategoryId: "x", createdAt: "2026-01-01" };
    const after = { ...before, contact: "099", subcategoryId: "y", createdAt: "2026-02-02", loyaltyTier: "Gold" };
    const s = summarizeAudit(
      audit({
        name: "Customer Updated",
        service: AuditServiceEnum.CUSTOMER,
        requestUrl: "/customers/9d6f768b-2ac3-4a36-bf77-97897ec6cf5c",
        oldValue: JSON.stringify(before),
        newValue: JSON.stringify(after),
      }),
    );
    expect(s.ref).toBeUndefined();
    expect(s.link).toBe("/customers/9d6f768b-2ac3-4a36-bf77-97897ec6cf5c");
    expect(s.changes).toEqual([
      { field: "Phone", before: "012", after: "099" },
      { field: "Loyalty tier", before: "—", after: "Gold" },
    ]);
  });

  it("formats unit price in dollars and stock in whole units", () => {
    const u = { id: "11111111-2222-3333-4444-555555555555", name: "Bottle", price: 1500, quantity: 12000, toBaseUnit: 1000, product };
    const s = summarizeAudit(
      audit({ name: "Unit Updated", service: AuditServiceEnum.UNIT, requestUrl: "/units/" + u.id, oldValue: JSON.stringify(u), newValue: JSON.stringify({ ...u, price: 1800, quantity: 10000 }) }),
    );
    expect(s.changes).toEqual([
      { field: "Price", before: "$15.00", after: "$18.00" },
      { field: "In stock", before: "12", after: "10" },
    ]);
    expect(s.link).toBe("/inventory/units/edit/" + u.id);
  });

  it("survives broken JSON", () => {
    const s = summarizeAudit(audit({ oldValue: "{oops", newValue: null }));
    expect(s.changes).toEqual([]);
  });
});
