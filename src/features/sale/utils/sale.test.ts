import { describe, expect, it } from "vitest";
import {
  makeItem,
  makeMaintenanceService,
  makeProduct,
  makeSaleResponseDto,
  makeService,
  makeUnit,
} from "@/test/fixtures";
import {
  calculateServiceItemTotalCost,
  calculateTotalCost,
  calculateUnitItemTotalCost,
  convertSaleResponseDtoToSale,
  getServicesTotal,
  getSubtotal,
  getTotal,
  getUnitsTotal,
} from "./sale";

const litre = makeUnit({
  id: "unit-litre",
  toBaseUnit: 1000,
  product: makeProduct({ id: "product-bulk-oil", variable: true, baseUnit: "L" }),
});

describe("line totals", () => {
  it("applies the per-unit discount before multiplying by quantity", () => {
    expect(calculateTotalCost(1250, 50, 2)).toBe(2400);
    expect(calculateTotalCost(1250, 0, 0)).toBe(0);
  });

  it("prices a discrete item by its unit count", () => {
    const item = makeItem({ price: 1250, discount: 50, quantity: 3000 });
    expect(calculateUnitItemTotalCost(item.price, item.discount, item)).toBe(3600);
  });

  it("prices a variable item by its measured quantity", () => {
    const item = makeItem({ price: 400, discount: 0, quantity: 2500, unit: litre });
    expect(calculateUnitItemTotalCost(item.price, item.discount, item)).toBe(1000);
  });

  it("prices a service as a single unit", () => {
    expect(calculateServiceItemTotalCost(800, 300)).toBe(500);
  });
});

describe("sale totals", () => {
  const items = [
    makeItem({ id: "a", price: 1250, discount: 50, quantity: 2000 }),
    makeItem({ id: "b", price: 400, discount: 0, quantity: 2500, unit: litre }),
  ];
  const services = [
    makeMaintenanceService({ service: makeService({ id: "s1", price: 500 }), discount: 100 }),
    makeMaintenanceService({ service: makeService({ id: "s2", price: 800 }) }),
  ];

  it("sums unit items", () => {
    expect(getUnitsTotal(items)).toBe(2400 + 1000);
    expect(getUnitsTotal([])).toBe(0);
  });

  it("sums services using their own price and discount", () => {
    expect(getServicesTotal(services)).toBe(400 + 800);
    expect(getServicesTotal([])).toBe(0);
  });

  it("adds items and services into the subtotal", () => {
    expect(getSubtotal({ items, maintenanceServices: services })).toBe(4600);
  });

  it("subtracts the order discount, accepting numeric strings", () => {
    expect(getTotal({ items, maintenanceServices: services, discount: 600 })).toBe(4000);
    expect(getTotal({ items, maintenanceServices: services, discount: "600" })).toBe(4000);
    expect(getTotal({ items: [], maintenanceServices: services, discount: 0 })).toBe(1200);
  });
});

describe("convertSaleResponseDtoToSale", () => {
  it("maps the sale and converts each item's unit", () => {
    const dto = makeSaleResponseDto();
    const sale = convertSaleResponseDtoToSale(dto);

    expect(sale).toMatchObject({
      id: dto.id,
      dueAt: dto.dueAt,
      discount: dto.discount,
      status: dto.status,
      paymentType: dto.paymentType,
      customer: dto.customer,
      vehicle: dto.vehicle,
    });
    expect(sale.items).toHaveLength(1);
    expect(sale.items[0]).toMatchObject({ id: "item-1", price: 1250, discount: 50, quantity: 2000 });
    expect(sale.items[0].unit.id).toBe("unit-1");
    expect(sale.maintenance).toBeUndefined();
  });

  it("turns the maintenance timestamp into a Date and keeps its services", () => {
    const services = [makeMaintenanceService()];
    const dto = makeSaleResponseDto({
      maintenance: {
        id: "m-1",
        createdAt: "2026-01-15T09:00:00.000Z",
        saleId: "sale-1",
        vehicleId: "vehicle-1",
        mileage: 12000,
        note: "",
        services,
      },
    });

    const sale = convertSaleResponseDtoToSale(dto);

    expect(sale.maintenance?.createdAt).toBeInstanceOf(Date);
    expect(sale.maintenance?.createdAt.toISOString()).toBe("2026-01-15T09:00:00.000Z");
    expect(sale.maintenance?.services).toEqual(services);
  });

  it("rejects items whose unit has no id", () => {
    const dto = makeSaleResponseDto();
    dto.items[0].unit.id = undefined;
    expect(() => convertSaleResponseDtoToSale(dto)).toThrow();
  });
});
