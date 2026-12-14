import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  makeCustomer,
  makeItem,
  makeProduct,
  makeSaleResponseDto,
  makeService,
  makeServiceSelectorItem,
  makeUnit,
  makeVehicle,
} from "@/test/fixtures";
import { itemCount, oneUnitQty, usePosStore } from "./pos";

const DRAFT_KEY = "karas.pos.draft.v1";

const oilChange = makeService({ id: "oil-change", name: "Oil Change", price: 500 });
const brakeCheck = makeService({ id: "brake-check", name: "Brake Check", price: 800 });

const store = () => usePosStore.getState();
const savedDraft = () => JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");

const can4L = makeUnit({
  id: "can-4l",
  name: "4 L can",
  price: 600,
  toBaseUnit: 4000,
  product: makeProduct({ id: "bulk-oil", variable: true, baseUnit: "L" }),
});

beforeEach(() => {
  localStorage.clear();
  store().resetPos();
  store().setServiceSelectorItems([makeServiceSelectorItem(oilChange), makeServiceSelectorItem(brakeCheck)]);
});

describe("POS store: requestId", () => {
  it("is present on a fresh sale", () => {
    expect(typeof store().requestId).toBe("string");
    expect(store().requestId.length).toBeGreaterThan(0);
  });

  it("stays the same while the sale is edited", () => {
    const id = store().requestId;

    store().addItem(makeItem({ id: "a" }));
    store().addOneUnit(makeUnit({ id: "u-2" }));
    store().updateItem("a", makeItem({ id: "a", price: 999 }));
    store().setItemCount("a", 3);
    store().setDiscount(100);
    store().toggleService(oilChange);
    store().setVehicleAndCustomer(makeVehicle());
    store().setMileage(15000);
    store().setPaidAmount(500);
    store().setIssuedAt(new Date("2026-01-01T00:00:00.000Z"));
    store().removeItem("a");

    expect(store().requestId).toBe(id);
  });

  it("is a new one after resetPos", () => {
    const id = store().requestId;
    store().resetPos();
    expect(store().requestId).not.toBe(id);
    expect(store().requestId).toBeTruthy();
  });

  it("is saved with the draft and comes back with it", () => {
    store().addItem(makeItem({ id: "a" }));
    const id = store().requestId;
    expect(savedDraft().requestId).toBe(id);

    const raw = localStorage.getItem(DRAFT_KEY)!;
    store().resetPos();
    expect(store().requestId).not.toBe(id);

    localStorage.setItem(DRAFT_KEY, raw);
    store().restoreDraft();
    expect(store().requestId).toBe(id);
  });

  it("is picked up from the saved draft when the store module loads", async () => {
    store().addItem(makeItem({ id: "persisted" }));
    const id = store().requestId;

    vi.resetModules();
    const fresh = await import("./pos");

    expect(fresh.usePosStore.getState().requestId).toBe(id);
    expect(fresh.usePosStore.getState().items.map((i) => i.id)).toEqual(["persisted"]);
  });
});

describe("POS store: lines", () => {
  it("addItem appends a line", () => {
    store().addItem(makeItem({ id: "a" }));
    store().addItem(makeItem({ id: "b", quantity: 2000 }));
    expect(store().items.map((i) => [i.id, i.quantity])).toEqual([["a", 1000], ["b", 2000]]);
  });

  it("updateItem replaces only the matching line", () => {
    store().addItem(makeItem({ id: "a" }));
    store().addItem(makeItem({ id: "b" }));

    store().updateItem("b", makeItem({ id: "b", price: 637.5, discount: 10 }));

    expect(store().items[0]).toMatchObject({ id: "a", price: 1250, discount: 0 });
    expect(store().items[1]).toMatchObject({ id: "b", price: 637.5, discount: 10 });
  });

  it("updateItem with an unknown id changes nothing", () => {
    store().addItem(makeItem({ id: "a" }));
    store().updateItem("zzz", makeItem({ id: "zzz" }));
    expect(store().items.map((i) => i.id)).toEqual(["a"]);
  });

  it("removeItem drops only that line", () => {
    store().addItem(makeItem({ id: "a" }));
    store().addItem(makeItem({ id: "b" }));
    store().removeItem("a");
    expect(store().items.map((i) => i.id)).toEqual(["b"]);
  });

  it("addOneUnit adds one of the unit at its list price", () => {
    store().addOneUnit(can4L);
    expect(store().items).toHaveLength(1);
    expect(store().items[0]).toMatchObject({ unit: can4L, price: 600, discount: 0, quantity: 4000 });
    expect(itemCount(store().items[0])).toBe(1);
  });

  it("the same unit added twice stays as two lines (intended)", () => {
    const bottle = makeUnit({ id: "bottle" });
    store().addOneUnit(bottle);
    store().addOneUnit(bottle);

    expect(store().items).toHaveLength(2);
    expect(store().items[0].id).not.toBe(store().items[1].id);
    expect(store().items.every((i) => i.unit.id === "bottle" && i.quantity === 1000)).toBe(true);

    store().addItem(makeItem({ id: "x", unit: bottle }));
    store().addItem(makeItem({ id: "y", unit: bottle }));
    expect(store().items).toHaveLength(4);
  });

  it("setItemCount sets the count in units of the line", () => {
    store().addItem(makeItem({ id: "a" }));
    store().addItem(makeItem({ id: "can", unit: can4L, quantity: oneUnitQty(can4L) }));

    store().setItemCount("a", 3);
    store().setItemCount("can", 2.5);

    expect(store().items.find((i) => i.id === "a")?.quantity).toBe(3000);
    expect(store().items.find((i) => i.id === "can")?.quantity).toBe(10000);
    expect(itemCount(store().items.find((i) => i.id === "can")!)).toBe(2.5);
  });

  it("setItemCount to 0 (or less, or NaN) removes the line", () => {
    store().addItem(makeItem({ id: "a" }));
    store().addItem(makeItem({ id: "b" }));
    store().addItem(makeItem({ id: "c" }));

    store().setItemCount("a", 0);
    store().setItemCount("b", -1);
    store().setItemCount("c", NaN);

    expect(store().items).toEqual([]);
  });

  it("oneUnitQty falls back to 1000 when the unit has no conversion", () => {
    expect(oneUnitQty(makeUnit({ toBaseUnit: 0 }))).toBe(1000);
    expect(oneUnitQty(makeUnit({ toBaseUnit: 250 }))).toBe(250);
  });
});

describe("POS store: sale fields", () => {
  it("setDiscount sets the sale discount", () => {
    store().setDiscount(350);
    expect(store().discount).toBe(350);
  });

  it("toggleService adds a service at list price and ticks it, then removes and unticks it", () => {
    store().toggleService(oilChange);
    expect(store().maintenance.services).toEqual([{ id: "", service: oilChange, price: 500, discount: 0 }]);
    expect(store().serviceSelectorItems.find((s) => s.service.id === "oil-change")?.checked).toBe(true);
    expect(store().serviceSelectorItems.find((s) => s.service.id === "brake-check")?.checked).toBe(false);

    store().toggleService(brakeCheck);
    expect(store().maintenance.services.map((s) => s.service.id)).toEqual(["oil-change", "brake-check"]);

    store().toggleService(oilChange);
    expect(store().maintenance.services.map((s) => s.service.id)).toEqual(["brake-check"]);
    expect(store().serviceSelectorItems.find((s) => s.service.id === "oil-change")?.checked).toBe(false);
  });

  it("setVehicleAndCustomer takes the vehicle's customer, links maintenance and clears the odometer", () => {
    store().setMileage(9999);
    const vehicle = makeVehicle({ id: "v-1", customer: makeCustomer({ id: "c-1", name: "Sokha" }) });

    store().setVehicleAndCustomer(vehicle);

    expect(store().vehicle).toBe(vehicle);
    expect(store().customer).toMatchObject({ id: "c-1", name: "Sokha" });
    expect(store().maintenance.vehicleId).toBe("v-1");
    expect(store().mileage).toBeNull();
  });

  it("setMileage stores the reading, null clears it", () => {
    expect(store().mileage).toBeNull();
    store().setMileage(12345);
    expect(store().mileage).toBe(12345);
    store().setMileage(null);
    expect(store().mileage).toBeNull();
  });

  it("issuedAt defaults to null (now) and can be set and cleared", () => {
    expect(store().issuedAt).toBeNull();
    const at = new Date("2025-12-01T08:30:00.000Z");
    store().setIssuedAt(at);
    expect(store().issuedAt).toEqual(at);
    store().setIssuedAt(null);
    expect(store().issuedAt).toBeNull();
  });

  it("setPaidAmount stores the deposit", () => {
    store().setPaidAmount(1500);
    expect(store().paidAmount).toBe(1500);
  });
});

describe("POS store: draft", () => {
  it("every change of a new sale is saved", () => {
    store().addItem(makeItem({ id: "a", price: 637.5 }));
    store().setDiscount(100);
    store().setMileage(4200);

    const d = savedDraft();
    expect(d.items.map((i: { id: string; price: number }) => [i.id, i.price])).toEqual([["a", 637.5]]);
    expect(d.discount).toBe(100);
    expect(d.mileage).toBe(4200);
  });

  it("restoreDraft brings back the parked sale with real Dates and keeps the service list", () => {
    const issuedAt = new Date("2025-11-20T03:00:00.000Z");
    const dueAt = new Date("2026-02-01T00:00:00.000Z");
    const vehicle = makeVehicle({ id: "v-7" });
    store().addItem(makeItem({ id: "a", quantity: 3000 }));
    store().toggleService(oilChange);
    store().setVehicleAndCustomer(vehicle);
    store().setMileage(15000);
    store().setDiscount(200);
    store().setPaidAmount(700);
    store().setIssuedAt(issuedAt);
    store().setDueAt(dueAt);
    const raw = localStorage.getItem(DRAFT_KEY)!;

    store().resetPos();
    localStorage.setItem(DRAFT_KEY, raw);
    store().restoreDraft();

    const s = store();
    expect(s.items.map((i) => [i.id, i.quantity])).toEqual([["a", 3000]]);
    expect(s.maintenance.services.map((m) => m.service.id)).toEqual(["oil-change"]);
    expect(s.maintenance.createdAt).toBeInstanceOf(Date);
    expect(s.vehicle.id).toBe("v-7");
    expect(s.customer.id).toBe(vehicle.customer.id);
    expect(s.mileage).toBe(15000);
    expect(s.discount).toBe(200);
    expect(s.paidAmount).toBe(700);
    expect(s.issuedAt).toBeInstanceOf(Date);
    expect(s.issuedAt?.toISOString()).toBe(issuedAt.toISOString());
    expect(s.dueAt).toBeInstanceOf(Date);
    expect(s.dueAt.toISOString()).toBe(dueAt.toISOString());
    expect(s.isInit).toBe(false);
    expect(s.serviceSelectorItems).toHaveLength(2);
  });

  it("restoreDraft with no draft gives a clean sale", () => {
    store().addItem(makeItem());
    localStorage.clear();
    store().restoreDraft();
    expect(store().items).toEqual([]);
    expect(store().discount).toBe(0);
  });

  it("restoreDraft ignores a corrupt draft", () => {
    store().addItem(makeItem());
    localStorage.setItem(DRAFT_KEY, "{not json");
    store().restoreDraft();
    expect(store().items).toEqual([]);
  });

  it("editing an existing sale does not overwrite the parked draft, and restoreDraft puts it back", () => {
    store().addItem(makeItem({ id: "parked" }));
    const id = store().requestId;

    store().setPosState(makeSaleResponseDto());
    expect(store().isInit).toBe(true);
    store().setDiscount(999);
    expect(savedDraft().items.map((i: { id: string }) => i.id)).toEqual(["parked"]);
    expect(savedDraft().discount).toBe(0);

    store().restoreDraft();
    expect(store().isInit).toBe(false);
    expect(store().items.map((i) => i.id)).toEqual(["parked"]);
    expect(store().requestId).toBe(id);
  });

  it("resetPos clears everything back to a walk-in sale", () => {
    store().addItem(makeItem());
    store().toggleService(oilChange);
    store().setVehicleAndCustomer(makeVehicle());
    store().setDiscount(100);
    store().setMileage(5000);
    store().setPaidAmount(300);
    store().setIssuedAt(new Date());

    store().resetPos();

    const s = store();
    expect(s.items).toEqual([]);
    expect(s.maintenance.services).toEqual([]);
    expect(s.discount).toBe(0);
    expect(s.mileage).toBeNull();
    expect(s.paidAmount).toBe(0);
    expect(s.issuedAt).toBeNull();
    expect(s.isInit).toBe(false);
    expect(s.vehicle.plateNumber).toBe("-");
    expect(s.customer.id).toBe("");
    expect(s.serviceSelectorItems.every((x) => !x.checked)).toBe(true);
    expect(savedDraft().items).toEqual([]);
  });
});
