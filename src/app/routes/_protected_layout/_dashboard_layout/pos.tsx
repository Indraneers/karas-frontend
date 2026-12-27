import { createFileRoute } from '@tanstack/react-router';
import { PosForm } from '@/features/pos/components/pos-form';
import { createSale } from '@/features/sale/api/sale';
import { rememberCreatedSale } from '@/lib/view-mode';
import { SaleRequestDto } from '@/features/sale/types/sale.dto';

export const Route = createFileRoute('/_protected_layout/_dashboard_layout/pos')({
  component: () => <PosPage />
});

async function handlePayment(saleRequestDto: SaleRequestDto) {
  const sale = await createSale(saleRequestDto);
  // klube only: so a sale created on the demo link always shows there
  rememberCreatedSale(sale.id);
  return sale;
}

export function PosPage() {
  return (
    <PosForm handlePayment={handlePayment} />
  );
}