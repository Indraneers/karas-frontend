import { beforeEach, describe, expect, it } from "vitest";
import {
  makeItem,
  makeMaintenanceService,
  makeProduct,
  makeSaleResponseDto,
  makeService,
  makeUnit,
} from "@/test/fixtures";
import { PaymentType, StatusEnum } from "@/features/sale/types/sale";
import {
  calculateTotalCost,
  calculateUnitItemTotalCost,
  getSubtotal,
  getTotal,
} from "@/features/sale/utils/sale";
import { usePosStore } from "../store/pos";
import { convertPosStoreToSaleRequestDto } from "./pos";

const store = () => usePosStore.getState();

const bulkOil = makeProduct({ id: "bulk-oil", variable: true, baseUnit: "L" });
const can4L = makeUnit({ id: "can-4l", price: 600, toBaseUnit: 4000, product: bulkOil });

beforeEach(() => {
  localStorage.clear();
  store().resetPos();
});

describe("convertPosStoreToSaleRequestDto", () => {
  it("sends the requestId for a new sale", () => {
    const dto = convertPosStoreToSaleRequestDto(store(), StatusEnum.PAID, PaymentType.CASH, "u");
    expect(dto.requestId).toBe(store().requestId);
    expect(dto.requestId).toBeTruthy();
  });

  it("omits requestId when editing an existing sale (isInit)", () => {
    store().setPosState(makeSaleResponseDto());
    expect(store().isInit).toBe(true);

    const dto = convertPosStoreToSaleRequestDto(store(), StatusEnum.PAID, PaymentType.CASH, "u");

    expect(dto.requestId).toBeUndefined();
  });

  it("carries every line's unit, price, discount and quantity in order", () => {
    store().addItem(makeItem({ id: "a", unit: makeUnit({ id: "u-a" }), price: 1250, discount: 50, quantity: 2000 }));
    store().addItem(makeItem({ id: "b", unit: makeUnit({ id: "u-a" }), price: 1100, discount: 0, quantity: 1000 }));
    store().addItem(makeItem({ id: "c", unit: can4L, price: 600, discount: 25, quantity: 8000 }));

    const dto = convertPosStoreToSaleRequestDto(store(), StatusEnum.PAID, PaymentType.CASH, "u");

    expect(dto.items).toEqual([
      { unitId: "u-a", price: 1250, discount: 50, quantity: 2000 },
      { unitId: "u-a", price: 1100, discount: 0, quantity: 1000 },
      { unitId: "can-4l", price: 600, discount: 25, quantity: 8000 },
    ]);
  });

  it("keeps exact fractional per-litre prices and discounts", () => {
    store().addItem(makeItem({ id: "c", unit: can4L, price: 637.5, discount: 12.3456, quantity: 4000 }));
    store().addItem(makeItem({ id: "d", unit: can4L, price: 333.3333, discount: 0, quantity: 3000 }));

    const dto = convertPosStoreToSaleRequestDto(store(), StatusEnum.PAID, PaymentType.CASH, "u");

    expect(dto.items[0].price).toBe(637.5);
    expect(dto.items[0].discount).toBe(12.3456);
    expect(dto.items[1].price).toBe(333.3333);
  });

  it("carries the sale discount, mileage and issuedAt", () => {
    const at = new Date("2025-10-10T10:10:00.000Z");
    store().setDiscount(450);
    store().setMileage(23000);
    store().setIssuedAt(at);

    const dto = convertPosStoreToSaleRequestDto(store(), StatusEnum.PAID, PaymentType.BANK, "u");

    expect(dto.discount).toBe(450);
    expect(dto.mileage).toBe(23000);
    expect(dto.createdAt).toBe(at.toISOString());
    expect(dto.paymentType).toBe(PaymentType.BANK);
  });

  it("leaves createdAt out when issuedAt is now (null)", () => {
    const dto = convertPosStoreToSaleRequestDto(store(), StatusEnum.PAID, PaymentType.CASH, "u");
    expect(dto.createdAt).toBeUndefined();
    expect(dto.mileage).toBeNull();
  });

  it("dates the maintenance by issuedAt when set", () => {
    const at = new Date("2025-10-10T10:10:00.000Z");
    store().setServiceSelectorItems([]);
    store().toggleService(makeService({ id: "s1", price: 500 }));
    store().setIssuedAt(at);

    const dto = convertPosStoreToSaleRequestDto(store(), StatusEnum.PAID, PaymentType.CASH, "u");

    expect(dto.maintenance?.createdAt).toBe(at.toISOString());
  });

  it("sends paidAmount only on a held sale", () => {
    store().setPaidAmount(800);
    expect(convertPosStoreToSaleRequestDto(store(), StatusEnum.HOLD, PaymentType.CASH, "u").paidAmount).toBe(800);
    expect(convertPosStoreToSaleRequestDto(store(), StatusEnum.PAID, PaymentType.CASH, "u").paidAmount).toBe(0);
  });
});

describe("totals: line total = Math.round((price - discount) * qty)", () => {
  it("calculateTotalCost rounds once at the end", () => {
    expect(calculateTotalCost(637.5, 0, 4)).toBe(2550);
    expect(calculateTotalCost(333.3333, 0, 3)).toBe(1000);
    expect(calculateTotalCost(1250, 50, 2)).toBe(2400);
    expect(calculateTotalCost(1000, 0, 0.3335)).toBe(334);
    for (const [p, d, q] of [[637.5, 12.5, 1.5], [199.99, 0, 7], [1234.5678, 34.5678, 2.25]]) {
      expect(calculateTotalCost(p, d, q)).toBe(Math.round((p - d) * q));
    }
  });

  it("a 4 L can quoted at $25.50 (637.5 c/L) totals exactly $25.50", () => {
    const item = makeItem({ unit: can4L, price: 637.5, discount: 0, quantity: 4000 });
    expect(calculateUnitItemTotalCost(item.price, item.discount, item)).toBe(2550);
  });

  it("discrete lines multiply by the count of units", () => {
    const item = makeItem({ price: 1250, discount: 250, quantity: 3000 });
    expect(calculateUnitItemTotalCost(item.price, item.discount, item)).toBe(3000);
  });

  it("getSubtotal sums items and services; getTotal takes off the sale discount (string or number)", () => {
    const items = [
      makeItem({ id: "a", price: 1250, discount: 50, quantity: 2000 }),
      makeItem({ id: "b", unit: can4L, price: 637.5, discount: 0, quantity: 4000 }),
    ];
    const maintenanceServices = [
      makeMaintenanceService({ service: makeService({ id: "s1", price: 500 }), discount: 100 }),
    ];

    expect(getSubtotal({ items, maintenanceServices })).toBe(2400 + 2550 + 400);
    expect(getTotal({ items, maintenanceServices, discount: 350 })).toBe(5000);
    expect(getTotal({ items, maintenanceServices, discount: "350" })).toBe(5000);
    expect(getTotal({ items: [], maintenanceServices: [], discount: 0 })).toBe(0);
  });
});
