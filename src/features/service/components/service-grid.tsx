import { T } from "@/lib/i18n";
import { openEditSheet } from "@/features/edit-sheet/store";
import { useQuery } from "@tanstack/react-query";

import { Plus, Wrench } from "lucide-react";
import { deleteAutoService, getAutoServices } from "../api/auto-services";
import { convertServiceDtoToService } from "../utils/service";
import { ServiceActions } from "./service-actions";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/features/currency/utils/currency";
import { cn } from "@/lib/utils";

/** Labour the shop charges for, as tiles: name, price, tap to edit. */
export function ServiceGrid({ className }: { className?: string }) {
  const { isError, isLoading, data } = useQuery({
    queryKey: ["services"],
    queryFn: () => getAutoServices(),
  });
  const services = (data ?? []).map(convertServiceDtoToService).sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));

  if (isError) {
    return <p className={cn("rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground", className)}><T>Couldn't load services. Try again in a moment.</T></p>;
  }

  return (
    <div className={cn("grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]", className)}>
      {isLoading &&
        Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-[148px] rounded-2xl" />)}
      {services.map((s) => (
        <div
          key={s.id}
          role="link"
          tabIndex={0}
          onClick={() => openEditSheet({ kind: "service", id: s.id })}
          onKeyDown={(e) => e.key === "Enter" && openEditSheet({ kind: "service", id: s.id })}
          className={cn(
            "group relative flex h-[148px] cursor-pointer flex-col justify-between rounded-2xl border bg-card p-4 transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            !s.active && "bg-secondary/40"
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="grid size-10 place-items-center rounded-xl bg-secondary text-foreground">
              <Wrench className="size-[18px]" strokeWidth={1.8} />
            </span>
            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
              {!s.active && <Badge variant="secondary"><T>Hidden</T></Badge>}
              <ServiceActions value={s} handleDelete={deleteAutoService} />
            </div>
          </div>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold" title={s.name}>{s.name}</div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight tabular-nums">{formatMoney(s.price)}</span>
              <span className="text-xs text-muted-foreground"><T>labour</T></span>
            </div>
          </div>
        </div>
      ))}
      {!isLoading && (
        <button
          type="button"
          onClick={() => openEditSheet({ kind: "service" })}
          className="flex h-[148px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-foreground/20 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-secondary/40 hover:text-foreground"
        >
          <span className="grid size-10 place-items-center rounded-full bg-secondary">
            <Plus className="size-[18px]" />
          </span>
          <T>{services.length ? "Add a service" : "Add your first service"}</T>
        </button>
      )}
    </div>
  );
}
