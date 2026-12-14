import { T } from "@/lib/i18n";
import { Section } from '@/components/section';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { createFileRoute, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { Box, Boxes, Grid3x3, LayoutGrid, LucideIcon } from 'lucide-react';

export const Route = createFileRoute('/_protected_layout/_dashboard_layout/inventory/_inventory_layout')({
  component: () => <InventoryLayout />
});

interface InventoryTabNavData {
  icon: LucideIcon;
  url: string;
  title: string;
}

const data: InventoryTabNavData[] = [
  { icon: Boxes, url: '/inventory/units', title: 'Stock' },
  { icon: Box, url: '/inventory/products', title: 'Products' },
  { icon: Grid3x3, url: '/inventory/subcategories', title: 'Subcategories' },
  { icon: LayoutGrid, url: '/inventory/categories', title: 'Categories' }
];

export function InventoryLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <Section className='flex flex-col h-full'>
      {/* The tabs are this area's header bar; each page's own title bar is redundant. */}
      <div className='sticky -top-4 lg:-top-6 z-20 -mx-4 -mt-4 mb-5 flex h-[60px] shrink-0 items-center gap-4 border-b bg-card/90 px-4 backdrop-blur-md lg:-mx-6 lg:-mt-6 lg:px-6'>
      <h1 className='text-[17px] font-semibold tracking-tight'><T>Inventory</T></h1>
      <Tabs value={location.pathname}>
        <TabsList>
          {
            data.map((d) => (
              <TabsTrigger 
                onClick={() => navigate({ to: d.url })}
                value={d.url} 
                key={d.url}
              >
                <d.icon size={16} />
                <span className='ml-2'><T>{d.title}</T></span>
              </TabsTrigger>
            ))
          }
        </TabsList>
      </Tabs>
      </div>
      <div className='flex flex-col grow h-full [&>[data-section-header]]:hidden'>
        <Outlet />
      </div>
    </Section>
  );
}