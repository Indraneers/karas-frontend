import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ellipsis } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePosStore } from "@/features/pos/store/pos";
import { createVehicle } from "@/features/vehicle/api/vehicle";
import { createCustomer, getCustomers } from "@/features/customer/api/customer";
import { VehicleType } from "@/features/vehicle/types/vehicle";
import { CustomerDto } from "@/features/customer/types/customer.dto";
import MotorbikeIcon from "@/features/vehicle/assets/motorbike.svg?react";
import TuktukIcon from "@/features/vehicle/assets/tuktuk.svg?react";
import CarIcon from "@/features/vehicle/assets/car.svg?react";
import TruckIcon from "@/features/vehicle/assets/truck.svg?react";
import { toastError } from "@/lib/toast";
import { cn } from "@/lib/utils";

const TYPES: { value: VehicleType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: VehicleType.MOTORBIKE, label: "Motorcycle", icon: MotorbikeIcon },
  { value: VehicleType.TUK_TUK, label: "Tuk-tuk", icon: TuktukIcon },
  { value: VehicleType.PASSENGER_CAR, label: "Car", icon: CarIcon },
  { value: VehicleType.COMMERCIAL_VEHICLE, label: "Truck", icon: TruckIcon },
  { value: VehicleType.OTHER, label: "Other", icon: Ellipsis },
];

const WALK_IN = "Walk-in";

/** Customer names are unique in the DB, so walk-ins share one record. */
async function findOrCreateWalkIn(): Promise<CustomerDto> {
  const page = await getCustomers({ q: WALK_IN, page: 0 });
  const hit = page.content.find((c) => c.name?.trim().toLowerCase() === WALK_IN.toLowerCase());
  if (hit) return hit;
  return createCustomer({ id: "", name: WALK_IN, note: "", address: "", contact: "" });
}

/**
 * Doop "New vehicle" tray: everything optional except the type. Plate can be
 * partial ("1A"), owner can be left blank (walk-in). Saves owner + vehicle and
 * attaches both to the sale; the odometer typed here goes on the sale too.
 */
export function QuickVehicleSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const { customer, setVehicleAndCustomer, setMileage } = usePosStore();
  const hasCustomer = !!customer?.id;

  const [type, setType] = useState<VehicleType>(VehicleType.MOTORBIKE);
  const [plate, setPlate] = useState("");
  const [model, setModel] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [km, setKm] = useState("");

  useEffect(() => {
    if (open) {
      setType(VehicleType.MOTORBIKE);
      setPlate("");
      setModel("");
      setName("");
      setPhone("");
      setKm("");
    }
  }, [open]);

  const save = useMutation({
    mutationFn: async () => {
      let owner: CustomerDto;
      if (hasCustomer) owner = customer;
      else if (name.trim()) {
        owner = await createCustomer({ id: "", name: name.trim(), contact: phone.trim(), note: "", address: "" });
      } else owner = await findOrCreateWalkIn();

      const mileage = km ? Number(km.replace(/[^\d]/g, "")) : 0;
      return createVehicle({
        id: "",
        customer: owner,
        plateNumber: plate.trim().toUpperCase() || "-",
        makeAndModel: model.trim() || "-",
        vehicleType: type,
        mileage,
        vinNo: "",
        engineNo: "",
        note: "",
      });
    },
    onSuccess: (v) => {
      qc.invalidateQueries({ queryKey: ["vehicles"] });
      qc.invalidateQueries({ queryKey: ["customers"] });
      setVehicleAndCustomer(v);
      if (km) setMileage(Number(km.replace(/[^\d]/g, "")));
      onOpenChange(false);
    },
    onError: (e: Error) =>
      toastError(
        /unique|duplicate|exists/i.test(e.message)
          ? "A customer with that name already exists. Search for them instead, or add a surname."
          : e.message
      ),
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[440px] gap-0 p-0 sm:max-w-[440px]">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="text-xl font-semibold">New vehicle</SheetTitle>
          <SheetDescription>
            {hasCustomer ? `For ${customer.name}` : "Only the type is needed. Leave the rest blank for a walk-in."}
          </SheetDescription>
        </SheetHeader>

        <form
          className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-6"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <div className="grid grid-cols-5 gap-2">
            {TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                aria-pressed={type === t.value}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-3 text-xs font-medium transition-colors",
                  type === t.value ? "border-foreground bg-foreground text-background" : "border-input bg-card hover:bg-secondary"
                )}
              >
                <t.icon className="size-7" />
                {t.label}
              </button>
            ))}
          </div>

          <Field label="Plate" hint="Partial is fine">
            <Input
              autoFocus
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
              placeholder="2AB-1234"
              className="font-mono uppercase"
            />
          </Field>
          <Field label="Make & model">
            <Input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Honda Dream 2019" />
          </Field>
          <Field label="Odometer" hint="km">
            <Input
              inputMode="numeric"
              value={km}
              onChange={(e) => {
                const d = e.target.value.replace(/[^\d]/g, "").slice(0, 8);
                setKm(d ? Number(d).toLocaleString() : "");
              }}
              placeholder="0"
              className="font-mono"
            />
          </Field>

          {!hasCustomer && (
            <div className="flex flex-col gap-4 border-t pt-6">
              <Field label="Owner" hint="Optional">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
              </Field>
              <Field label="Phone" hint="Optional">
                <Input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="012 345 678" />
              </Field>
            </div>
          )}

          <div className="mt-auto flex gap-2 pt-2">
            <Button type="button" variant="secondary" size="lg" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="lg" className="flex-1" disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save and attach"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex items-baseline justify-between text-[13px] font-medium">
        {label}
        {hint && <span className="font-normal text-muted-foreground">{hint}</span>}
      </span>
      {children}
    </label>
  );
}
