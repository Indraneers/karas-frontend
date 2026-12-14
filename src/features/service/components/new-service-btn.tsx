import { T } from "@/lib/i18n";
import { openEditSheet } from "@/features/edit-sheet/store";
import { Button } from "@/components/ui/button";

import { Plus } from "lucide-react";

export function NewServiceButton() {
  return (
    <Button 
      onClick={() => openEditSheet({ kind: "service" })}
    >
      <span><Plus className='font-bold' size={16} /></span>
      <T>New service</T>
    </Button>
  );
}