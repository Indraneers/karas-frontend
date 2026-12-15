import { UnitResponseDto } from "@/features/unit/types/unit.dto";
import { StockUpdate } from "./stock-update.enum";

export interface RestockItemResponseDto {
  id: string;
  unit: UnitResponseDto;
  quantity: number;
  status: StockUpdate;
  /** Stock before this line; null on old restocks. */
  stockBefore: number | null;
}

export interface RestockItemRequestDto {
  unitId: string;
  quantity: number;
  status: StockUpdate;
}
