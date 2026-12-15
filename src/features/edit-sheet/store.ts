import { create } from "zustand";
import { CustomerDto } from "@/features/customer/types/customer.dto";
import { VehicleDto } from "@/features/vehicle/types/vehicle.dto";

export type EditTarget =
  | { kind: "service"; id?: string }
  | { kind: "customer"; id?: string }
  | {
      kind: "vehicle";
      id?: string;
      customer?: CustomerDto;
      /** For a vehicle in use on a sale: gets the saved copy, and Delete is hidden. */
      onSaved?: (vehicle: VehicleDto) => void;
    };

interface EditSheetState {
  target: EditTarget | null;
  open: (target: EditTarget) => void;
  close: () => void;
}

/** One sheet for editing or adding a service, customer or vehicle, opened from anywhere. */
export const useEditSheet = create<EditSheetState>((set) => ({
  target: null,
  open: (target) => set({ target }),
  close: () => set({ target: null }),
}));

export const openEditSheet = (target: EditTarget) => useEditSheet.getState().open(target);
