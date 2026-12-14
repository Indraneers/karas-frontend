import { beforeEach, describe, expect, it } from "vitest";
import { makeItem, makeService, makeServiceSelectorItem, makeUnit, makeVehicle } from "@/test/fixtures";
import { PaymentType, StatusEnum } from "@/features/sale/types/sale";
import { usePosStore } from "../store/pos";
import { convertPosStoreToSaleRequestDto } from "./pos";

const store = () => usePosStore.getState();

beforeEach(() => {
  store().resetPos();
  store().setServiceSelectorItems([makeServiceSelectorItem(makeService({ id: "oil-change", price: 500 }))]);
});

describe("convertPosStoreToSaleRequestDto", () => {
  it("sends unit ids with price, discount and raw quantity", () => {
    store().addItem(makeItem({ id: "a", price: 1250, discount: 50, quantity: 2000, unit: makeUnit({ id: "unit-7" }) }));
    store().setDiscount(100);

    const dto = convertPosStoreToSaleRequestDto(store(), StatusEnum.PAID, PaymentType.CASH, "user-1");

    expect(dto).toMatchObject({
      id: "",
      discount: 100,
      status: StatusEnum.PAID,
      paymentType: PaymentType.CASH,
      userId: "user-1",
      items: [{ unitId: "unit-7", price: 1250, discount: 50, quantity: 2000 }],
    });
    expect(dto.dueAt).toBe(store().dueAt.toISOString());
  });

  it("omits maintenance when no service was added", () => {
    const dto = convertPosStoreToSaleRequestDto(store(), StatusEnum.HOLD, PaymentType.NONE, "user-1");
    expect(dto.maintenance).toBeUndefined();
  });

  it("includes maintenance services with an ISO timestamp", () => {
    store().setVehicleAndCustomer(makeVehicle({ id: "v-1" }));
    store().addService("oil-change");

    const dto = convertPosStoreToSaleRequestDto(store(), StatusEnum.HOLD, PaymentType.BANK, "user-1");

    expect(dto.maintenance?.vehicleId).toBe("v-1");
    expect(dto.maintenance?.services).toHaveLength(1);
    expect(dto.maintenance?.services[0]).toMatchObject({ price: 500, discount: 0 });
    expect(typeof dto.maintenance?.createdAt).toBe("string");
    expect(dto.vehicleId).toBe("v-1");
    expect(dto.customerId).toBe("customer-1");
  });

  it("sends empty ids for a walk-in sale", () => {
    const dto = convertPosStoreToSaleRequestDto(store(), StatusEnum.HOLD, PaymentType.CASH, "user-1");
    expect(dto.vehicleId).toBe("");
    expect(dto.customerId).toBe("");
  });
});
