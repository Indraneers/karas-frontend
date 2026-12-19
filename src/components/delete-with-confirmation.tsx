import { useState } from "react";
import { Trash } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTr } from "@/lib/i18n";

interface DeleteWithConfirmationProps {
  onConfirm: () => void;
  isLoading?: boolean;
  object: string;
  /** replaces "This action cannot be undone." when the delete can be undone */
  description?: string;
}

export function DeleteWithConfirmation({
  onConfirm,
  isLoading,
  object,
  description,
}: DeleteWithConfirmationProps) {
  const [open, setOpen] = useState(false);
  const tr = useTr();
  const what = tr(object);

  const handleConfirm = () => {
    onConfirm();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="flex items-center gap-2 w-full"
          onClick={(e) => e.stopPropagation()}
        >
          <Trash className="w-4 h-4" />
          {tr("Delete {what}", { what })}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tr("Delete this {what}?", { what })}</DialogTitle>
          <DialogDescription>{description ?? tr("This action cannot be undone.")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {tr("Cancel")}
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={isLoading}
          >
            {tr(isLoading ? "Deleting..." : "Delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
