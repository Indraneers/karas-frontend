import { create } from 'zustand';
import { VehicleDto } from '@/features/vehicle/types/vehicle.dto';
import { CustomerDto } from '@/features/customer/types/customer.dto';
import { ServiceSelectorItem } from '@/features/service/types/service-selector-item';
// import { getCheckedServiceItem } from '@/features/service-selector/utils/service-selector';
import { SaleResponseDto } from '@/features/sale/types/sale.dto';
import { convertSaleResponseDtoToSale } from '@/features/sale/utils/sale';
import { Sale } from '@/features/sale/types/sale';
import { Item } from '@/features/sale/types/item';
import { Maintenance } from '@/features/maintenance/types/maintenance';
import { MaintenanceService } from '@/features/maintenance/types/maintenance-service';
import { VehicleType } from '@/features/vehicle/types/vehicle';
import { Unit } from '@/features/unit/types/unit';
import { Service as AutoService } from '@/features/service/types/service';
import { countOf, withCount } from '@/features/pos/utils/sell-by';
import { convertDiscreteQuantityToVariableQuantity } from '@/features/unit/util/convert';

/** Quantity (internal units) of exactly one of this unit: one bottle, one pack. */
export function oneUnitQty(unit: Unit): number {
  return convertDiscreteQuantityToVariableQuantity(1, unit.toBaseUnit || 1000);
}

/** The number on the line: bottles, or litres when it is sold by the litre. */
export const itemCount = countOf;

function moveTo<T>(list: T[], idOf: (t: T) => string, id: string, overId: string): T[] {
  const from = list.findIndex((t) => idOf(t) === id);
  const to = list.findIndex((t) => idOf(t) === overId);
  if (from < 0 || to < 0 || from === to) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

const defaultVehicle: VehicleDto = {
  engineNo: '-',
  makeAndModel: '-',
  vinNo: '-',
  mileage: 0,
  note: '',
  plateNumber: '-',
  vehicleType: VehicleType.EMPTY,
  customer: {
    id: '',
    name: '',
    note: '',
    address: '',
    contact: ''
  }
};

function newRequestId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
}

function getDefaultPosState(): PosState {
  return {
    maintenance: {
      id: '',
      createdAt: new Date(),
      saleId : '',
      vehicleId: '',
      mileage: 0,
      note: '',
      services: []
    },
    serviceSelectorItems: [],
    items: [],
    vehicle: defaultVehicle,
    customer: {
      id: '',
      name: '',
      note: '',
      address: '',
      contact: ''
    },
    discount: 0,
    dueAt: new Date(),
    mileage: null,
    paidAmount: 0,
    issuedAt: null,
    requestId: newRequestId(),
    openItem: null,
    isInit: false
  };
}

export interface PosState {
  maintenance: Maintenance;
  serviceSelectorItems: ServiceSelectorItem[];
  items: Item[];
  vehicle: VehicleDto;
  customer: CustomerDto;
  discount: number;
  dueAt: Date;
  /** odometer reading typed at the counter (km); null = not taken */
  mileage: number | null;
  /** cents paid now when holding a sale */
  paidAmount: number;
  /** when the sale happened; null = now (back-entering paper receipts) */
  issuedAt: Date | null;
  /** one id per sale being rung up: a retried submit can't make a second sale */
  requestId: string;
  /** The one cart line being edited. */
  openItem: string | null;
  isInit: boolean;
}

export interface PosStateWithFunctions extends PosState {
  setServiceSelectorItems: (as: ServiceSelectorItem[]) => void;
  addService: (s: string) => void;
  updateService: (serviceId: string, s: MaintenanceService) => void
  removeService: (serviceId: string) => void;
  addItem: (i: Item) => void;
  /** Tile tap: +1 of this unit (merges with an existing line of the same unit). */
  addOneUnit: (unit: Unit) => void;
  setOpenItem: (itemId: string | null) => void;
  /** Set the number on a line; 0 removes it. */
  setItemCount: (itemId: string, count: number) => void;
  /** Drag a cart line to where another one sits. The order is what the sale saves. */
  moveItem: (itemId: string, overId: string) => void;
  moveService: (serviceId: string, overId: string) => void;
  /** Services tab tap: add or remove an auto-service line. */
  toggleService: (service: AutoService) => void;
  updateItem: (itemId: string, i: Item) => void
  removeItem: (itemId: string) => void;
  setCustomer: (c: CustomerDto) => void;
  setVehicle: (v: VehicleDto) => void;
  setVehicleAndCustomer: (v: VehicleDto) => void;
  setDefaultVehicleAndCustomer: () => void;
  setDefaultVehicle: () => void;
  resetPos: () => void;
  restoreDraft: () => void;
  setDiscount: (discount: number) => void;
  setPosState: (saleDto: SaleResponseDto | undefined) => void;
  setDueAt: (date: Date | undefined) => void;
  setMileage: (km: number | null) => void;
  setPaidAmount: (cents: number) => void;
  setIssuedAt: (at: Date | null) => void;
}

export const usePosStore = create<PosStateWithFunctions>((set) => ({
  ...getDefaultPosState(),
  setServiceSelectorItems: (autoServices: ServiceSelectorItem[]) => set((state) => {
    return { 
      ...state, 
      serviceSelectorItems: autoServices 
    };
  }),
  addService: (sId: string) => set((state) => {
    const newState = { ...state };
    const serviceSelectorItem = newState.serviceSelectorItems.find((s) => s.service.id === sId);

    if (!serviceSelectorItem) {
      return state;
    }
    

    const { service } = serviceSelectorItem;

    const maintenanceService: MaintenanceService = {
      id: '',
      service,
      price: service.price,
      discount: 0
    };

    newState.maintenance.services.push(maintenanceService);
    serviceSelectorItem.checked = true;

    return newState;
  }),
  updateService: (serviceId: string, ms: MaintenanceService) => set((state) => {
    const newState = { ...state };
    newState.maintenance.services = newState.maintenance.services.map((a) => {
      if (a.service.id === serviceId) {
        return ms;
      }
      return a;
    });

    return newState;
  }),
  removeService: (sId: string) => set((state) => {
    const newState = { ...state };
    const serviceSelectorItem = newState.serviceSelectorItems.find((s) => s.service.id === sId);

    if (!serviceSelectorItem) {
      return state;
    }
    
    newState.maintenance.services = newState.maintenance.services.filter((s) => s.service.id !== sId);
    serviceSelectorItem.checked = false;

    return newState;
  }),
  addOneUnit: (unit: Unit) => set((state) => {
    // every tap is its own line: the same unit can be sold twice at different counts or prices
    const step = oneUnitQty(unit);
    const line: Item = { id: crypto.randomUUID(), unit, price: unit.price, discount: 0, quantity: step };
    return { items: [...state.items, line], openItem: line.id };
  }),
  setOpenItem: (openItem: string | null) => set({ openItem }),
  setItemCount: (itemId: string, count: number) => set((state) => {
    if (!(count > 0)) return { items: state.items.filter((i) => i.id !== itemId) };
    return {
      items: state.items.map((i) => (i.id === itemId ? withCount(i, count) : i))
    };
  }),
  moveItem: (itemId: string, overId: string) => set((state) => ({
    items: moveTo(state.items, (i) => i.id, itemId, overId)
  })),
  moveService: (serviceId: string, overId: string) => set((state) => ({
    maintenance: {
      ...state.maintenance,
      services: moveTo(state.maintenance.services, (m) => m.service.id, serviceId, overId)
    }
  })),
  toggleService: (service: AutoService) => set((state) => {
    const has = state.maintenance.services.some((m) => m.service.id === service.id);
    const services = has
      ? state.maintenance.services.filter((m) => m.service.id !== service.id)
      : [...state.maintenance.services, { id: '', service, price: service.price, discount: 0 }];
    return {
      maintenance: { ...state.maintenance, services },
      serviceSelectorItems: state.serviceSelectorItems.map((x) =>
        x.service.id === service.id ? { ...x, checked: !has } : x
      )
    };
  }),
  addItem: (i: Item) => set((state) => ({ ...state, items: [...state.items, i], openItem: i.id })),
  updateItem: (itemId: string, i: Item) => set((state) => {
    const newState = { ...state };
    newState.items = newState.items.map((item) => {
      if (itemId === item.id) {
        return i;
      }
      return item;
    });
    return newState;
  }),
  removeItem: (itemId: string) => set((state) => ({ ...state, items: state.items.filter(i => itemId !== i.id) })),
  setVehicle: (vehicle: VehicleDto) => set((state) => ({ ...state, vehicle, mileage: null, maintenance: { ...state.maintenance, vehicleId: vehicle.id || '' } })),
  setCustomer: (customer: CustomerDto) => set((state) => ({ ...state, customer: customer, vehicle: defaultVehicle })),
  setVehicleAndCustomer: (vehicle: VehicleDto) => set((state) => ({ ...state, vehicle, mileage: null, customer: vehicle.customer, maintenance: { ...state.maintenance, vehicleId: vehicle.id || '' } })),
  setDefaultVehicleAndCustomer: () => set((state) => ({ ...state, vehicle: defaultVehicle, customer: defaultVehicle.customer })),
  restoreDraft: () => set((state) => ({
    ...getDefaultPosState(),
    ...readDraft(),
    serviceSelectorItems: state.serviceSelectorItems
  })),
  resetPos: () => set(((state) => {
    return {
      ...getDefaultPosState(),
      serviceSelectorItems: state.serviceSelectorItems.map(sst => ({ ...sst, checked: false }))
    };
  })),
  setDefaultVehicle: () => set((state) => ({ ...state, vehicle: defaultVehicle })),
  setDiscount: (discount: number) => set((state) => ({ ...state, discount })),
  setPosState: (saleDto: SaleResponseDto | undefined) => set((state) => {
    if (!saleDto || !state.serviceSelectorItems) {
      return state;
    }

    const sale: Sale = convertSaleResponseDtoToSale(saleDto);

    // const services: ServiceItem[] =
    //   sale.items
    //     .filter((i) => i.type === 'service');

    // const selectedServices: ServiceSelectorItem[] =
    //   state.defaultServices.map(ds => {
    //     const service = services.find(s => s.service?.id === ds.service.id);
    //     if (service) {
    //       return {
    //         ...ds,
    //         discount: service.discount,
    //         price: service.price,
    //         checked: true
    //       };
    //     }
    //     return ds;
    //   });
      
    return {
      ...state,
      isInit: true,
      dueAt: new Date(sale.dueAt),
      items: sale.items,
      maintenance: sale.maintenance
        ? { ...sale.maintenance, createdAt: new Date(sale.maintenance.createdAt) }
        : { ...getDefaultPosState().maintenance, vehicleId: sale.vehicle.id || '' },
      vehicle: sale.vehicle,
      customer: sale.customer,
      user: sale.user,
      discount: sale.discount,
      mileage: saleDto.mileage ?? null,
      paidAmount: saleDto.paidAmount ?? 0,
      issuedAt: saleDto.createdAt ? new Date(saleDto.createdAt) : null
    };
  }),
  setDueAt: (dueAt: Date | undefined) => set((state) => ({ ...state, dueAt })),
  setMileage: (mileage: number | null) => set((state) => ({ ...state, mileage })),
  setPaidAmount: (paidAmount: number) => set((state) => ({ ...state, paidAmount })),
  setIssuedAt: (issuedAt: Date | null) => set((state) => ({ ...state, issuedAt }))
}));

/*
 * The sale being rung up survives a refresh, a crash of the tablet browser or a
 * detour to look at a customer's history. Only new sales are kept (isInit =
 * editing an existing sale, which lives on the server already).
 */
const DRAFT_KEY = 'karas.pos.draft.v1';
type Draft = Pick<PosState, 'items' | 'maintenance' | 'vehicle' | 'customer' | 'discount' | 'dueAt' | 'mileage' | 'paidAmount' | 'issuedAt' | 'requestId'>;

function readDraft(): Partial<Draft> {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return {};
    const d = JSON.parse(raw) as Draft;
    const out = {
      ...d,
      dueAt: d.dueAt ? new Date(d.dueAt) : new Date(),
      issuedAt: d.issuedAt ? new Date(d.issuedAt) : null,
    } as Partial<Draft>;
    // older drafts may lack maintenance: keep the default instead of wiping it
    if (d.maintenance) out.maintenance = { ...d.maintenance, createdAt: new Date(d.maintenance.createdAt) };
    else delete out.maintenance;
    return out;
  } catch {
    return {};
  }
}

usePosStore.setState((s) => ({ ...s, ...readDraft() }));
usePosStore.subscribe((s) => {
  if (s.isInit) return;
  try {
    const d: Draft = {
      items: s.items, maintenance: s.maintenance, vehicle: s.vehicle, customer: s.customer,
      discount: s.discount, dueAt: s.dueAt, mileage: s.mileage, paidAmount: s.paidAmount, issuedAt: s.issuedAt, requestId: s.requestId
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  } catch { /* storage full / private mode */ }
});

// export function useCheckedServices(): ServiceItem[] {
//   const { services } = usePosStore();
//   return getCheckedServiceItem(services);
// }