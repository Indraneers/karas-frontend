import { UserDto } from "@/features/user/types/user.dto";
import { RestockItemRequestDto, RestockItemResponseDto } from "./restock-item.dto";

export interface RestockRequestDto {
  items: RestockItemRequestDto[];
  note: string;
  /** Sending the same id again returns the restock it already made. */
  requestId: string;
}

export interface RestockResponseDto {
  id: string;
  items: RestockItemResponseDto[];
  user: UserDto | null;
  note: string | null;
  createdAt: string;
}
