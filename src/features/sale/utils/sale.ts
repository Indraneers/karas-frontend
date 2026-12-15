import { Item } from "../types/item";
import { ItemResponseDto } from "../types/item.dto";
import { Sale } from "../types/sale";
import {  SaleResponseDto } from "../types/sale.dto";
import { convertUnitDtoToUnit } from "@/features/unit/util/convert";
import { MaintenanceService } from "@/features/maintenance/types/maintenance-service";

export function convertSaleResponseDtoToSale(saleResponseDto: SaleResponseDto): Sale {
  return {
    id: saleResponseDto.id,
    dueAt: saleResponseDto.dueAt,
    status: saleResponseDto.status,
    paymentType: saleResponseDto.paymentType,
    discount: saleResponseDto.discount,
    user: saleResponseDto.user,
    vehicle: saleResponseDto.vehicle,
    customer: saleResponseDto.customer,
    items: saleResponseDto.items.map((i) => convertItemDtoToItem(i)),
    createdAt: saleResponseDto.createdAt,
    updatedAt: saleResponseDto.updatedAt,
    mileage: saleResponseDto.mileage ?? null,
    paidAmount: saleResponseDto.paidAmount ?? 0,
    maintenance: saleResponseDto.maintenance ?
      {
        ...saleResponseDto.maintenance,
        createdAt: new Date(saleResponseDto.maintenance.createdAt)
      }
      :
      undefined
  };
}


export function convertItemDtoToItem(itemDto: ItemResponseDto): Item {
  return {
    id: itemDto.id,
    price: itemDto.price,
    discount: itemDto.discount,
    quantity: itemDto.quantity,
    unit: convertUnitDtoToUnit(itemDto.unit),
    ...(itemDto.stockUnit ? { stockUnit: convertUnitDtoToUnit(itemDto.stockUnit) } : {})
  };
}

export function calculateUnitItemTotalCost(price: number, discount: number, item: Item) {
  // Not the rounded quantity people read: 1 L is 0.0048 of a
  // 208 L drum, and cutting that to 0.004 takes a sixth off the price.
  const { product, toBaseUnit } = item.unit;
  return calculateTotalCost(price, discount, item.quantity / (product.variable ? 1000 : toBaseUnit || 1000));
}

export function calculateServiceItemTotalCost(price: number, discount: number) {
  return calculateTotalCost(
    price,
    discount,
    1
  );
}

/** Line total in whole cents. Per-litre prices may carry fractions of a cent. */
export function calculateTotalCost(price: number, discount: number, qty: number) {
  return Math.round((price - discount) * qty);
}

export function getUnitsTotal(items: Item[]): number {
  return items.reduce((prev, curr) => {
    const itemTotal = calculateUnitItemTotalCost(curr.price, curr.discount, curr);
    return prev + itemTotal;
  }, 0);
}

export function getServicesTotal(services: MaintenanceService[]): number {
  return services.reduce((prev, curr) => {
    const serviceTotal = calculateTotalCost(curr.price, curr.discount, 1);
    return prev + serviceTotal;
  }, 0);
}

// TODO: add maintenances
export function getSubtotal({ items, maintenanceServices }: { items: Item[], maintenanceServices: MaintenanceService[] }) {
  return getUnitsTotal(items) + getServicesTotal(maintenanceServices);
}

export function getTotal
({ items, maintenanceServices, discount }: { items: Item[], maintenanceServices: MaintenanceService[], discount: string | number}) {
  return  getUnitsTotal(items) + getServicesTotal(maintenanceServices) - Number(discount);
}