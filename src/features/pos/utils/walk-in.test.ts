import { describe, expect, it, vi } from "vitest";
import { CustomerDto } from "@/features/customer/types/customer.dto";
import { VehicleDto } from "@/features/vehicle/types/vehicle.dto";
import { VehicleType } from "@/features/vehicle/types/vehicle";
import { findOrCreateWalkIn, isSharedWalkInVehicle, isWalkInSale, WalkInApi } from "./walk-in";

const walkIn: CustomerDto = { id: "c1", name: "Walk-in", note: "", address: "", contact: "" };
const vehicle = (o: Partial<VehicleDto>): VehicleDto => ({
  id: "v", customer: walkIn, plateNumber: "", makeAndModel: "-", vehicleType: VehicleType.OTHER,
  mileage: 0, vinNo: "", engineNo: "", note: "", ...o,
});
const page = (content: CustomerDto[]) => ({ content, last: true, totalElements: content.length } as never);

function api(over: Partial<WalkInApi> = {}): WalkInApi {
  return {
    getCustomers: vi.fn(async () => page([walkIn])),
    createCustomer: vi.fn(async (c) => ({ ...c, id: "new-c" })),
    getVehiclesByCustomerId: vi.fn(async () => []),
    createVehicle: vi.fn(async (v) => ({ ...v, id: "new-v" })),
    ...over,
  };
}

describe("walk-in", () => {
  it("reuses the shared walk-in vehicle: no new vehicle per sale", async () => {
    const a = api({
      getVehiclesByCustomerId: vi.fn(async () => [vehicle({ id: "plated", plateNumber: "2A-1234" }), vehicle({ id: "shared" })]),
    });
    const v = await findOrCreateWalkIn(a);
    expect(v.id).toBe("shared");
    expect(v.customer).toEqual(walkIn);
    expect(a.createVehicle).not.toHaveBeenCalled();
    expect(a.createCustomer).not.toHaveBeenCalled();
  });

  it("creates the Walk-in customer and their blank vehicle the first time only", async () => {
    const a = api({ getCustomers: vi.fn(async () => page([{ ...walkIn, id: "x", name: "Walk-in Sokha" }])) });
    const v = await findOrCreateWalkIn(a);
    expect(a.createCustomer).toHaveBeenCalledWith(expect.objectContaining({ name: "Walk-in" }));
    expect(a.createVehicle).toHaveBeenCalledWith(
      expect.objectContaining({ plateNumber: "", vehicleType: VehicleType.OTHER, customer: expect.objectContaining({ id: "new-c" }) })
    );
    expect(v.id).toBe("new-v");
  });

  it("tells the shared walk-in apart from a real vehicle", () => {
    expect(isSharedWalkInVehicle(vehicle({}))).toBe(true);
    expect(isSharedWalkInVehicle(vehicle({ plateNumber: "1B-5678" }))).toBe(false);
    expect(isSharedWalkInVehicle(vehicle({ makeAndModel: "Honda Dream" }))).toBe(false);
    expect(isSharedWalkInVehicle(vehicle({ vehicleType: VehicleType.MOTORBIKE }))).toBe(false);
    expect(isWalkInSale({ name: "Sokha" }, vehicle({}))).toBe(false);
    expect(isWalkInSale({ name: " walk-in " }, vehicle({}))).toBe(true);
  });
});
