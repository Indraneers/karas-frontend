import { AppConfig } from "@/features/app-config/types/app-config";
import { CustomerDto } from "@/features/customer/types/customer.dto";
import { MaintenanceService } from "@/features/maintenance/types/maintenance-service";
import { ProductRequestDto } from "@/features/product/types/product.dto";
import { Item } from "@/features/sale/types/item";
import { PaymentType, StatusEnum } from "@/features/sale/types/sale";
import { SaleResponseDto } from "@/features/sale/types/sale.dto";
import { Service } from "@/features/service/types/service";
import { ServiceSelectorItem } from "@/features/service/types/service-selector-item";
import { Unit } from "@/features/unit/types/unit";
import { UnitResponseDto } from "@/features/unit/types/unit.dto";
import { VehicleDto } from "@/features/vehicle/types/vehicle.dto";
import { VehicleType } from "@/features/vehicle/types/vehicle";

// Money is stored in cents and quantities in "variable" units (1/1000), as the
// backend does, so fixtures use raw integer values.

export function makeProduct(overrides: Partial<ProductRequestDto> = {}): ProductRequestDto {
  return {
    id: "product-1",
    name: "Engine Oil 10W-40",
    identifier: "EO-1040",
    subcategoryId: "subcategory-1",
    unitCount: 1,
    variable: false,
    baseUnit: "",
    ...overrides,
  };
}

export function makeUnit(overrides: Partial<Unit> = {}): Unit {
  return {
    id: "unit-1",
    name: "Bottle",
    quantity: 10000,
    price: 1250,
    product: makeProduct(),
    subcategory: "Oils",
    subcategoryImg: "",
    category: "Lubricants",
    toBaseUnit: 1000,
    img: "",
    ...overrides,
  };
}

export function makeItem(overrides: Partial<Item> = {}): Item {
  return {
    id: "item-1",
    price: 1250,
    discount: 0,
    quantity: 1000,
    unit: makeUnit(),
    ...overrides,
  };
}

export function makeService(overrides: Partial<Service> = {}): Service {
  return {
    id: "service-1",
    name: "Oil Change",
    active: true,
    price: 500,
    ...overrides,
  };
}

export function makeMaintenanceService(overrides: Partial<MaintenanceService> = {}): MaintenanceService {
  const service = overrides.service ?? makeService();
  return {
    id: "",
    service,
    price: service.price,
    discount: 0,
    ...overrides,
  };
}

export function makeServiceSelectorItem(service: Service, checked = false): ServiceSelectorItem {
  return {
    price: service.price,
    discount: 0,
    quantity: 1,
    service,
    checked,
  };
}

export function makeCustomer(overrides: Partial<CustomerDto> = {}): CustomerDto {
  return {
    id: "customer-1",
    name: "Dara",
    note: "",
    address: "Phnom Penh",
    contact: "012345678",
    ...overrides,
  };
}

export function makeVehicle(overrides: Partial<VehicleDto> = {}): VehicleDto {
  return {
    id: "vehicle-1",
    customer: makeCustomer(),
    vinNo: "VIN123",
    engineNo: "ENG123",
    mileage: 12000,
    note: "",
    plateNumber: "2A-1234",
    makeAndModel: "Honda Dream",
    vehicleType: VehicleType.MOTORBIKE,
    ...overrides,
  };
}

export function makeUnitResponseDto(overrides: Partial<UnitResponseDto> = {}): UnitResponseDto {
  const { id, name, quantity, price, product, subcategory, subcategoryImg, category, toBaseUnit, img } = makeUnit();
  return {
    id,
    name,
    quantity,
    price,
    product,
    subcategory,
    subcategoryImg,
    category,
    toBaseUnit,
    img,
    ...overrides,
  };
}

export function makeSaleResponseDto(overrides: Partial<SaleResponseDto> = {}): SaleResponseDto {
  return {
    id: "sale-1",
    dueAt: "2026-01-15T10:00:00.000Z",
    createdAt: "2026-01-15T09:00:00.000Z",
    updatedAt: "2026-01-15T09:30:00.000Z",
    discount: 100,
    user: { id: "user-1", username: "cashier" },
    customer: makeCustomer(),
    vehicle: makeVehicle(),
    items: [
      {
        id: "item-1",
        price: 1250,
        discount: 50,
        quantity: 2000,
        unit: makeUnitResponseDto(),
      },
    ],
    status: StatusEnum.HOLD,
    paymentType: PaymentType.CASH,
    ...overrides,
  };
}

export function makeAppConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    id: 1,
    branchNameEn: "Karas Auto Service",
    branchNameKh: "ការ៉ាស់ សេវាកម្មរថយន្ត",
    logo: "",
    logoUrl: null,
    addressEn: "12 Street 271, Phnom Penh",
    addressKh: "ផ្លូវ ២៧១ ភ្នំពេញ",
    phoneNumbers: ["012 345 678", "", "098 765 432"],
    ...overrides,
  };
}
