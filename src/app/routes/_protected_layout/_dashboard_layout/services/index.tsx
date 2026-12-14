import { T } from "@/lib/i18n";
import { Section } from '@/components/section';
import { SectionContent } from '@/components/section-content';
import { SectionHeader } from '@/components/section-header';
import { TypographyH1 } from '@/components/ui/typography/h1';
import { NewServiceButton } from '@/features/service/components/new-service-btn';
import { ServiceGrid } from '@/features/service/components/service-grid';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_protected_layout/_dashboard_layout/services/')({
  component: () => <ServicePage />
});

export function ServicePage() {
  return (
    <Section>
      <SectionHeader>
        <TypographyH1><T>Services</T></TypographyH1>
      </SectionHeader>
      <SectionContent>
        <div className='flex items-end justify-between gap-4'>
          <p className='max-w-md text-sm text-muted-foreground'>
            <T>Labour you charge for. The price here is what the sale starts with; you can change it on each sale.</T>
          </p>
          <NewServiceButton />
        </div>
        <ServiceGrid className='mt-6' />
      </SectionContent>
    </Section>
  );
}
