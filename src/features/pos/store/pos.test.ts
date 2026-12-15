import { beforeEach, describe, expect, it } from "vitest";
import {
  makeCustomer,
  makeItem,
  makeSaleResponseDto,
  makeService,
  makeServiceSelectorItem,
  makeVehicle,
} from "@/test/fixtures";
import { getSubtotal, getTotal } from "@/features/sale/utils/sale";
import { VehicleType } from "@/features/vehicle/types/vehicle";
import { usePosStore } from "./pos";

const oilChange = makeService({ id: "oil-change", name: "Oil Change", price: 500 });
const brakeCheck = makeService({ id: "brake-check", name: "Brake Check", price: 800 });

const store = () => usePosStore.getState();

beforeEach(() => {
  store().resetPos();
  store().setServiceSelectorItems([
    makeServiceSelectorItem(oilChange),
    makeServiceSelectorItem(brakeCheck),
  ]);
});

describe("POS store: services", () => {
  it("adds a service at its list price and ticks it in the selector", () => {
    store().addService("oil-change");

    expect(store().maintenance.services).toEqual([
      { id: "", service: oilChange, price: 500, discount: 0 },
    ]);
    expect(store().serviceSelectorItems.find((s) => s.service.id === "oil-change")?.checked).toBe(true);
  });

  it("ignores services that are not in the selector", () => {
    store().addService("unknown");
    expect(store().maintenance.services).toHaveLength(0);
  });

  it("updates a service's price and discount", () => {
    store().addService("oil-change");
    const [ms] = store().maintenance.services;

    store().updateService("oil-change", { ...ms, price: 650, discount: 50 });

    expect(store().maintenance.services[0]).toMatchObject({ price: 650, discount: 50 });
  });

  it("removes a service and unticks it", () => {
    store().addService("oil-change");
    store().addService("brake-check");

    store().removeService("oil-change");

    expect(store().maintenance.services.map((s) => s.service.id)).toEqual(["brake-check"]);
    expect(store().serviceSelectorItems.find((s) => s.service.id === "oil-change")?.checked).toBe(false);
  });
});

describe("POS store: unit items", () => {
  it("adds, updates and removes items by id", () => {
    store().addItem(makeItem({ id: "a", quantity: 1000 }));
    store().addItem(makeItem({ id: "b", quantity: 2000 }));

    store().updateItem("a", makeItem({ id: "a", quantity: 5000, discount: 25 }));
    expect(store().items.find((i) => i.id === "a")).toMatchObject({ quantity: 5000, discount: 25 });

    store().removeItem("b");
    expect(store().items.map((i) => i.id)).toEqual(["a"]);
  });
});

describe("POS store: totals", () => {
  it("combines items, services and the order discount", () => {
    store().addItem(makeItem({ id: "a", price: 1250, discount: 50, quantity: 2000 }));
    store().addService("oil-change");
    store().addService("brake-check");
    store().setDiscount(300);

    const { items, maintenance, discount } = store();
    expect(getSubtotal({ items, maintenanceServices: maintenance.services })).toBe(2400 + 500 + 800);
    expect(getTotal({ items, maintenanceServices: maintenance.services, discount })).toBe(3400);
  });
});

describe("POS store: customer and vehicle", () => {
  it("selecting a vehicle also selects its customer and links the maintenance", () => {
    const vehicle = makeVehicle({ id: "v-9", customer: makeCustomer({ id: "c-9" }) });

    store().setVehicleAndCustomer(vehicle);

    expect(store().vehicle).toBe(vehicle);
    expect(store().customer.id).toBe("c-9");
    expect(store().maintenance.vehicleId).toBe("v-9");
  });

  it("changing the customer clears the vehicle", () => {
    store().setVehicleAndCustomer(makeVehicle());

    store().setCustomer(makeCustomer({ id: "c-2" }));

    expect(store().customer.id).toBe("c-2");
    expect(store().vehicle.vehicleType).toBe(VehicleType.EMPTY);
    expect(store().vehicle.id).toBeUndefined();
  });

  it("can fall back to the walk-in defaults", () => {
    store().setVehicleAndCustomer(makeVehicle());
    store().setDefaultVehicleAndCustomer();

    expect(store().vehicle.plateNumber).toBe("-");
    expect(store().customer.id).toBe("");
  });
});

describe("POS store: reset and load", () => {
  it("reset clears the cart but keeps the service list unticked", () => {
    store().addItem(makeItem());
    store().addService("oil-change");
    store().setDiscount(100);
    store().setVehicleAndCustomer(makeVehicle());

    store().resetPos();

    expect(store().items).toEqual([]);
    expect(store().maintenance.services).toEqual([]);
    expect(store().discount).toBe(0);
    expect(store().customer.id).toBe("");
    expect(store().serviceSelectorItems).toHaveLength(2);
    expect(store().serviceSelectorItems.every((s) => !s.checked)).toBe(true);
  });

  it("does nothing when asked to load an undefined sale", () => {
    const before = store();
    store().setPosState(undefined);
    expect(store()).toBe(before);
  });

  it("loads an existing sale for editing", () => {
    const dto = makeSaleResponseDto({ discount: 250 });

    store().setPosState(dto);

    expect(store().isInit).toBe(true);
    expect(store().discount).toBe(250);
    expect(store().dueAt.toISOString()).toBe(dto.dueAt);
    expect(store().items.map((i) => i.id)).toEqual(["item-1"]);
    expect(store().customer).toEqual(dto.customer);
    expect(store().vehicle).toEqual(dto.vehicle);
  });
});

describe("moving cart lines", () => {
  const ids = () => usePosStore.getState().items.map((i) => i.id);

  it("drops a line where another one sits, both ways, and ignores unknown ids", () => {
    const { resetPos, addItem, moveItem } = usePosStore.getState();
    resetPos();
    ["a", "b", "c"].forEach((id) => addItem(makeItem({ id })));

    moveItem("a", "c");
    expect(ids()).toEqual(["b", "c", "a"]);
    moveItem("a", "b");
    expect(ids()).toEqual(["a", "b", "c"]);
    moveItem("a", "nope");
    expect(ids()).toEqual(["a", "b", "c"]);
  });
});
