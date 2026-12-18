import { CustomerDto } from "@/features/customer/types/customer.dto";
import { VehicleDto } from "@/features/vehicle/types/vehicle.dto";
import { VehicleType } from "@/features/vehicle/types/vehicle";
import { Page } from "@/types/page";
import { APIQuery } from "@/types/query";

/** Stored name of the one customer every walk-in sale shares (names are unique). */
export const WALK_IN = "Walk-in";

const blank = (s?: string | null) => !s || !s.trim() || s.trim() === "-";

export const isWalkInCustomer = (c?: Pick<CustomerDto, "name"> | null) =>
  !!c?.name && c.name.trim().toLowerCase() === WALK_IN.toLowerCase();

/**
 * A sale must carry a customer and a vehicle. A walk-in has neither, so all of
 * them share the Walk-in customer and one blank vehicle of theirs (no plate, no
 * model, type Other) instead of a new empty vehicle per sale.
 */
export const isSharedWalkInVehicle = (v?: Pick<VehicleDto, "plateNumber" | "makeAndModel" | "vehicleType"> | null) =>
  !!v && blank(v.plateNumber) && blank(v.makeAndModel) && v.vehicleType === VehicleType.OTHER;

/** The sale is on the shared walk-in: no odometer, nothing to show but "Walk-in". */
export const isWalkInSale = (customer?: Pick<CustomerDto, "name"> | null, vehicle?: Pick<VehicleDto, "plateNumber" | "makeAndModel" | "vehicleType"> | null) =>
  isWalkInCustomer(customer) && isSharedWalkInVehicle(vehicle);

export interface WalkInApi {
  getCustomers: (q: APIQuery) => Promise<Page<CustomerDto>>;
  createCustomer: (c: CustomerDto) => Promise<CustomerDto>;
  getVehiclesByCustomerId: (id: string) => Promise<VehicleDto[]>;
  createVehicle: (v: VehicleDto) => Promise<VehicleDto>;
}

export async function findOrCreateWalkInCustomer(api: Pick<WalkInApi, "getCustomers" | "createCustomer">): Promise<CustomerDto> {
  const page = await api.getCustomers({ q: WALK_IN, page: 0 });
  const hit = page.content.find(isWalkInCustomer);
  if (hit) return hit;
  return api.createCustomer({ id: "", name: WALK_IN, note: "", address: "", contact: "" });
}

/** The Walk-in customer and their shared vehicle, created the first time only. */
export async function findOrCreateWalkIn(api: WalkInApi): Promise<VehicleDto> {
  const customer = await findOrCreateWalkInCustomer(api);
  const vehicles = await api.getVehiclesByCustomerId(customer.id);
  const shared = vehicles.find(isSharedWalkInVehicle);
  const vehicle =
    shared ??
    (await api.createVehicle({
      id: "",
      customer,
      plateNumber: "",
      makeAndModel: "-",
      vehicleType: VehicleType.OTHER,
      mileage: 0,
      vinNo: "",
      engineNo: "",
      note: "",
    }));
  return { ...vehicle, customer };
}
