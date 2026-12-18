import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from "@/components/ui/sheet";
import { InfoField } from "@/components/info-field";
import { VehicleDto } from "@/features/vehicle/types/vehicle.dto";
import { usePosStore } from "@/features/pos/store/pos";
import { Edit, X } from "lucide-react";
import { openEditSheet } from "@/features/edit-sheet/store";
import { vehicleTypeList } from "@/features/vehicle/utils/vehicle";
import { SalesHistory } from "@/features/sale/components/sales-history";
import { PhoneLink } from "@/features/customer/components/phone-link";
import { T, useTr } from "@/lib/i18n";

interface VehicleSheetProps {
  vehicle: VehicleDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** "-" is how an unknown value is stored. */
const shown = (s?: string | null) => (s && s.trim() && s.trim() !== "-" ? s : null);

/**
 * Read-only sheet for the picked vehicle. Edit opens the shared edit sheet.
 */
export function VehicleSheet({ vehicle, open, onOpenChange }: VehicleSheetProps) {
  const { setDefaultVehicle, setVehicle } = usePosStore();
  const tr = useTr();

  function handleClear() {
    setDefaultVehicle();
    onOpenChange(false);
  }

  function handleEdit() {
    if (!vehicle.id) return;
    onOpenChange(false);
    openEditSheet({ kind: "vehicle", id: vehicle.id, onSaved: setVehicle });
  }

  return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>
              {shown(vehicle.plateNumber) ?? tr("Vehicle")}
            </SheetTitle>
            <SheetDescription className="sr-only">
              <T>Details for the vehicle attached to this order.</T>
            </SheetDescription>
          </SheetHeader>

          <SheetBody className="space-y-5">
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground"><T>Details</T></h3>
              <div className="grid grid-cols-2 gap-3">
                <InfoField label={tr("Plate")}>{shown(vehicle.plateNumber) ?? "—"}</InfoField>
                <InfoField label={tr("Type")}>{tr(vehicleTypeList.find((t) => t.value === vehicle.vehicleType)?.content ?? "Other")}</InfoField>
                <InfoField label={tr("Make / Model")}>{shown(vehicle.makeAndModel) ?? "—"}</InfoField>
                <InfoField label={tr("Mileage")}>
                  {vehicle.mileage ? `${vehicle.mileage.toLocaleString()} km` : "—"}
                </InfoField>
                <InfoField label={tr("VIN")}>{shown(vehicle.vinNo) ?? "—"}</InfoField>
                <InfoField label={tr("Engine no.")}>{shown(vehicle.engineNo) ?? "—"}</InfoField>
              </div>
              {shown(vehicle.note) && <InfoField label={tr("Note")}>{vehicle.note}</InfoField>}
              {vehicle.customer?.name && (
                <InfoField label={tr("Owner")}>
                  {vehicle.customer.name}
                  {shown(vehicle.customer.contact) && <> · <PhoneLink phone={vehicle.customer.contact} /></>}
                </InfoField>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground"><T>Past visits</T></h3>
              {vehicle.id && <SalesHistory vehicleId={vehicle.id} />}
            </section>
          </SheetBody>

          <SheetFooter className="justify-between">
            <Button variant="ghost" className="-ml-3 h-11 rounded-full px-3" onClick={handleClear}>
              <X className="size-4" /> <T>Remove</T>
            </Button>
            <Button
              onClick={handleEdit}
              disabled={!vehicle.id}
              className="h-11 rounded-full px-6"
            >
              <Edit className="size-4" /> <T>Edit</T>
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
  );
}
