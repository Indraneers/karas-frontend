import { InfoField } from "../../../components/info-field";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { TypographyH2 } from "@/components/ui/typography/h2";
import { VehicleDto } from "@/features/vehicle/types/vehicle.dto";

export function VehicleInformation({ vehicle, className } : { vehicle: VehicleDto, className?: string }) {
  const tr = useTr();
  return (
    <div className={cn([
      className
    ])}>
      <TypographyH2>
          {tr("Vehicle Detail")}
      </TypographyH2>
      <InfoField className="mt-2" label={tr("Make & Model")}>
        <span className="font-medium">{vehicle.makeAndModel}</span>
      </InfoField>
      <div className="gap-2 grid grid-cols-2 grid-rows-2 mt-2">
        <InfoField label={tr("Plate Number")}>
          <span className="font-medium">{vehicle.plateNumber}</span>
        </InfoField>
        <InfoField className="ml-4" label={tr("Mileage")}>
          {vehicle.mileage}
        </InfoField>
        <InfoField className="col-span-2" label={tr("VIN N.O")}>
          {vehicle.vinNo}
        </InfoField>
        <InfoField label={tr("Engine N.O")}>
          {vehicle.engineNo}
        </InfoField>
      </div>
      <InfoField className="mt-2" label={tr("Vehicle Note")}>
        {vehicle.note}
      </InfoField>
    </div>
  );
}