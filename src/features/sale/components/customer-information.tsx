import { PhoneLink } from "@/features/customer/components/phone-link";
import { CustomerDto } from "@/features/customer/types/customer.dto";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { TypographyH2 } from "@/components/ui/typography/h2";
import { InfoField } from "@/components/info-field";

export function CustomerInformation({ customer, className } : { customer: CustomerDto, className?: string }) {
  const tr = useTr();
  return (
    <div className={cn([
      className
    ])}>
      <TypographyH2>
          {tr("Customer Detail")}
      </TypographyH2>
      <div className="xl:flex justify-between mt-2">
        <InfoField label={tr("Name")}>
          <span className="font-medium">{customer.name}</span>
        </InfoField>
        <InfoField className="mt-2 xl:mt-0" label={tr("Phone Number")}>
          <PhoneLink phone={customer.contact} />
        </InfoField>
      </div>
      <InfoField className="mt-2" label={tr("Address")}>
        {customer.address}
      </InfoField>
    </div>
  );
}