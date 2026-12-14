import { openEditSheet } from "@/features/edit-sheet/store";
import { Button } from "@/components/ui/button";

import { Plus } from "lucide-react";

export function NewCustomerButton() {
  return (
    <Button 
      onClick={() => openEditSheet({ kind: "customer" })}
    >
      <span><Plus className='font-bold' size={16} /></span>
      New customer
    </Button>
  );
}