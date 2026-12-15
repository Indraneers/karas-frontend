import { request } from "@/lib/request";
import { Page } from "@/types/page";
import { RestockRequestDto, RestockResponseDto } from "../types/restock.dto";

export const createRestock = async (restockDto: RestockRequestDto): Promise<RestockResponseDto> =>
  request({
    url: '/restock',
    method: 'POST',
    data: restockDto
  });

/** Newest first. */
export const getRestocks = async (page: number, size = 20): Promise<Page<RestockResponseDto>> =>
  request({
    url: '/restock',
    method: 'GET',
    params: { page, size }
  });
