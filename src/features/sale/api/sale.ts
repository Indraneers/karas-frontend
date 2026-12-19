import { request } from "@/lib/request";
import { SaleRequestDto, SaleResponseDto } from "../types/sale.dto";
import { Page } from "@/types/page";
import { APIQuery } from "@/types/query";

export const getSales = async(saleQuery: APIQuery): Promise<Page<SaleResponseDto>> => {
  return request({
    url: '/sales',
    method: 'GET',
    params: {
      page: saleQuery.page,
      size: saleQuery.size,
      q: saleQuery.q || undefined,
      createdAtFrom: saleQuery.createdAtFrom ? saleQuery.createdAtFrom as Date: undefined,
      createdAtTo: saleQuery.createdAtTo ? saleQuery.createdAtTo as Date : undefined,
      customerId: saleQuery.customerId,
      status: saleQuery.status,
      paymentType: saleQuery.paymentType,
      vehicleId: saleQuery.vehicleId,
      userId: saleQuery.userId
    }
  });
};

export const getSaleById = async(id: string): Promise<SaleResponseDto> =>
  request({
    url: '/sales/' + id,
    method: 'GET'
  });

export const createSale = async (saleRequestDto: SaleRequestDto): Promise<SaleResponseDto>  =>
  request({
    url: '/sales',
    method: 'POST',
    data: saleRequestDto
  });

export const updateSale = async (saleRequestDto: SaleRequestDto): Promise<SaleResponseDto> =>
  request({
    url: '/sales/' + saleRequestDto.id,
    method: 'PUT' ,
    data: saleRequestDto
  });

export const paySale = async (id: string): Promise<SaleResponseDto> =>
  request({
    url: '/sales/pay/' + id,
    method: 'PUT' 
  });
    
export const deleteSale = async(id: string): Promise<SaleResponseDto> =>
  request({
    url: '/sales/' + id,
    method: 'DELETE'
  });
/** Deleted sales keep their number and can be brought back. */
export const getDeletedSales = async (page = 0, size = 30, q?: string): Promise<Page<SaleResponseDto>> =>
  request({
    url: '/sales/deleted',
    method: 'GET',
    params: { page, size, q: q || undefined }
  });

export const restoreSale = async (id: string): Promise<SaleResponseDto> =>
  request({
    url: '/sales/' + id + '/restore',
    method: 'POST'
  });
