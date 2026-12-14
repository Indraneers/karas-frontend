import { Catalog } from './screen/catalog';
import { CartPanel } from './screen/cart-panel';
import { useQuery } from '@tanstack/react-query';
import { SaleRequestDto, SaleResponseDto } from '@/features/sale/types/sale.dto';
import { getSaleById } from '@/features/sale/api/sale';
import { useEffect } from 'react';
import { usePosStore } from '../store/pos';
import { LoadingSpinner } from '@/components/loading-spinner';

interface PosFormProps {
  saleId?: string;
  handlePayment: (saleRequestDto: SaleRequestDto) => Promise<SaleResponseDto>
}


export function PosForm({ saleId, handlePayment }: PosFormProps) {
  const { setPosState, isInit } = usePosStore();

  // Editing an old sale borrows the POS; leaving puts the parked new sale back.
  const restoreDraft = usePosStore((s) => s.restoreDraft);
  useEffect(() => {
    if (!saleId) {
      if (usePosStore.getState().isInit) restoreDraft();
      return;
    }
    return () => restoreDraft();
  }, [saleId, restoreDraft]);

  const saleQuery = useQuery({
    queryKey: ['sale-', saleId],
    queryFn: () => getSaleById(saleId as string),
    enabled: !!saleId
  });

  useEffect(() => {
    if (saleId) {
      setPosState(saleQuery.data);
    }
  }, [saleId, saleQuery.data, setPosState]);


  if (saleQuery.isError) {
    return "error";
  }

  if ((saleId && !isInit)) {
    return <div className='place-content-center grid'>
      <LoadingSpinner className='w-[200px] h-[200px]' />
    </div>;
  }
  

  // Doop "POS · desktop": catalog on the left, the sale on a full-height
  // panel on the right. Bleeds to the panel edges (cancels main padding).
  return (
    <div className='-mx-4 -mt-4 lg:-mx-6 lg:-mt-6 grid h-[calc(100%+1rem)] lg:h-[calc(100%+1.5rem)] min-h-0 grid-cols-1 md:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]'>
      <Catalog className='min-h-0 px-4 pt-4 lg:px-6 lg:pt-6' />
      <CartPanel className='min-h-0 border-l' saleId={saleId} handlePayment={handlePayment} />
    </div>
  );
}
