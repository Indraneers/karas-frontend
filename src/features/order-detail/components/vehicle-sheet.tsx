import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from "@/components/ui/sheet";
import { InfoField } from "@/components/info-field";
import { VehicleDto } from "@/features/vehicle/types/vehicle.dto";
import { usePosStore } from "@/features/pos/store/pos";
import { Edit, X } from "lucide-react";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateVehicle } from "@/features/vehicle/api/vehicle";
import { VehicleForm } from "@/features/vehicle/components/vehicle-form";
import { SalesHistory } from "@/features/sale/components/sales-history";
import { T, useTr } from "@/lib/i18n";

interface VehicleSheetProps {
  vehicle: VehicleDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Read-only sheet for the picked vehicle. Edit opens an inline edit sheet
 * (no page reroute). Service history slots in once a sales-by-vehicle
 * endpoint is wired.
 */
export function VehicleSheet({ vehicle, open, onOpenChange }: VehicleSheetProps) {
  const { setDefaultVehicle, setVehicle } = usePosStore();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const tr = useTr();

  const updateMutation = useMutation({
    mutationFn: (dto: VehicleDto) => updateVehicle(vehicle.id || "", dto),
    onSuccess: (updated) => {
      if (updated) setVehicle(updated);
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
    },
  });

  function handleClear() {
    setDefaultVehicle();
    onOpenChange(false);
  }

  function handleEdit() {
    if (!vehicle.id) return;
    setEditOpen(true);
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-[420px] sm:max-w-[420px] gap-0 p-0">
          <SheetHeader className="px-5 py-4 border-b border-border/60">
            <SheetTitle className="font-display text-xl font-medium">
              {vehicle.plateNumber || tr("Vehicle")}
            </SheetTitle>
            <SheetDescription className="text-xs">
              <T>Details for the vehicle attached to this order.</T>
            </SheetDescription>
          </SheetHeader>

          <div className="px-5 py-5 space-y-5 overflow-y-auto flex-1">
            <section className="space-y-3">
              <h3 className="font-display text-sm font-medium text-foreground"><T>Details</T></h3>
              <div className="grid grid-cols-2 gap-3">
                <InfoField label={tr("Plate")}>{vehicle.plateNumber || "—"}</InfoField>
                <InfoField label={tr("Type")}>{vehicle.vehicleType}</InfoField>
                <InfoField label={tr("Make / Model")}>{vehicle.makeAndModel || "—"}</InfoField>
                <InfoField label={tr("Mileage")}>
                  {vehicle.mileage?.toLocaleString() || 0} km
                </InfoField>
                <InfoField label={tr("VIN N.O")}>{vehicle.vinNo || "—"}</InfoField>
                <InfoField label={tr("Engine N.O")}>{vehicle.engineNo || "—"}</InfoField>
              </div>
              {vehicle.note && <InfoField label={tr("Note")}>{vehicle.note}</InfoField>}
              {vehicle.customer?.name && (
                <InfoField label={tr("Owner")}>
                  {vehicle.customer.name}
                  {vehicle.customer.contact && ` · ${vehicle.customer.contact}`}
                </InfoField>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground"><T>{"Visits & mileage"}</T></h3>
              {vehicle.id && <SalesHistory vehicleId={vehicle.id} />}
            </section>
          </div>

          <div className="mt-auto px-5 py-3 border-t border-border/60 flex items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={handleClear}>
              <X className="size-4" /> <T>Remove</T>
            </Button>
            <Button
              size="sm"
              onClick={handleEdit}
              disabled={!vehicle.id}
              className="bg-primary hover:bg-primary text-white"
            >
              <Edit className="size-4" /> <T>Edit</T>
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={editOpen} onOpenChange={setEditOpen}>
        <SheetContent side="right" className="w-[480px] sm:max-w-[480px] gap-0 p-0">
          <SheetHeader className="px-5 py-4 border-b border-border/60">
            <SheetTitle className="font-display text-xl font-medium"><T>Edit Vehicle</T></SheetTitle>
            <SheetDescription className="text-xs">
              <T>Make changes to this vehicle.</T>
            </SheetDescription>
          </SheetHeader>
          <div className="px-5 py-5 overflow-y-auto flex-1">
            <VehicleForm
              data={vehicle}
              defaultCustomer={vehicle.customer}
              isSheet
              handleSubmit={async (dto: VehicleDto) => {
                await updateMutation.mutateAsync(dto);
                setEditOpen(false);
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
