import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { deleteSale, restoreSale } from "../api/sale";
import { useTr } from "@/lib/i18n";

/** Delete is soft: the sale keeps its number, and the toast can bring it straight back. */
export function useDeleteSale() {
  const queryClient = useQueryClient();
  const tr = useTr();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["sales"] });
  const restore = useRestoreSale();

  return useMutation({
    mutationFn: (id: string) => deleteSale(id),
    onSuccess: (_, id) => {
      refresh();
      toast(tr("{id} deleted", { id }), {
        description: tr("Stock is back on the shelf."),
        action: { label: tr("Undo"), onClick: () => restore.mutate(id) },
      });
    },
  });
}

export function useRestoreSale() {
  const queryClient = useQueryClient();
  const tr = useTr();
  return useMutation({
    mutationFn: (id: string) => restoreSale(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["units"] });
      toast.success(tr("{id} restored", { id }));
    },
    onError: () => toast.error(tr("Couldn't restore. Try again.")),
  });
}
