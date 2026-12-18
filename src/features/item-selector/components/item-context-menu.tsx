import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { useTr } from "@/lib/i18n";

type Label = "unit" | "product" | "category" | "subcategory";
const EDIT: Record<Label, string> = {
  unit: "Edit unit",
  product: "Edit product",
  category: "Edit category",
  subcategory: "Edit subcategory",
};

/**
 * Wraps a selection card so right-clicking it opens an "Edit" action.
 * Pass `onEdit` to open the update sheet; without it the action falls back to a
 * "coming soon" toast.
 */
export function ItemContextMenu({
  label,
  name,
  onEdit,
  children,
}: {
  label: Label;
  name?: string;
  onEdit?: () => void;
  children: React.ReactNode;
}) {
  const tr = useTr();
  const edit = tr(EDIT[label]);
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className="w-48">
        <ContextMenuItem
          onSelect={() =>
            onEdit
              ? onEdit()
              : toast(name ? `${edit} · ${name}` : edit, { description: tr("Coming soon.") })
          }
        >
          <Pencil className="size-3.5" />
          {edit}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
