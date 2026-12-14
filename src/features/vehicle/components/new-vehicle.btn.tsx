import { openEditSheet } from "@/features/edit-sheet/store";
import { T } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

import { Plus } from "lucide-react";

export function NewVehicleButton() {
  return (
    <Button 
      onClick={() => openEditSheet({ kind: "vehicle" })}
    >
      <span><Plus className='font-bold' size={16} /></span>
      <T>New vehicle</T>
    </Button>
  );
}