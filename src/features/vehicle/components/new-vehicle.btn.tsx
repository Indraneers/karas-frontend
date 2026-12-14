import { openEditSheet } from "@/features/edit-sheet/store";
import { Button } from "@/components/ui/button";

import { Plus } from "lucide-react";

export function NewVehicleButton() {
  return (
    <Button 
      onClick={() => openEditSheet({ kind: "vehicle" })}
    >
      <span><Plus className='font-bold' size={16} /></span>
      New vehicle
    </Button>
  );
}