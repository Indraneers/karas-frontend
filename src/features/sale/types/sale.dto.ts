import { PaymentType, StatusEnum } from "./sale";
import { ItemRequestDto, ItemResponseDto } from "./item.dto";
import { UserDto } from "@/features/user/types/user.dto";
import { CustomerDto } from "@/features/customer/types/customer.dto";
import { VehicleDto } from "@/features/vehicle/types/vehicle.dto";
import { MaintenanceDto } from "@/features/maintenance/types/maintenance.dto";

export interface SaleRequestDto {
  id: string;
  dueAt: string;
  createdAt?: string;
  requestId?: string;
  discount: number;
  userId: string;
  customerId: string;
  vehicleId: string;
  items: ItemRequestDto[];
  status: StatusEnum;
  paymentType: PaymentType;
  maintenance?: MaintenanceDto;
  /** odometer at this visit, km */
  mileage?: number | null;
  /** cents already paid on a HOLD sale */
  paidAmount?: number;
}

export interface SaleResponseDto {
  id: string;
  dueAt: string;
  createdAt: string;
  updatedAt: string;
  discount: number;
  user: UserDto;
  customer: CustomerDto;
  vehicle: VehicleDto;
  items: ItemResponseDto[];
  status: StatusEnum;
  paymentType: PaymentType;
  maintenance?: MaintenanceDto;
  mileage?: number | null;
  paidAmount?: number;
  /** set only on a deleted sale */
  deletedAt?: string | null;
}
