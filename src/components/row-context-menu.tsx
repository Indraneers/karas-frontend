import { isValidElement, ReactElement } from "react";
import { EllipsisVertical, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DeleteWithConfirmation } from "@/components/delete-with-confirmation";
import { ContextOption } from "@/types/context-options";
import { cn } from "@/lib/utils";
import { T as Tx, trNow, useTr } from "@/lib/i18n";

export interface PendingConfirm {
  title: string;
  description?: string;
  action: string;
  run: () => void;
}

export interface Resolved {
  key: string | number;
  node: React.ReactNode;
  destructive: boolean;
  run?: () => void;
  confirm?: PendingConfirm;
}

/**
 * Older tables pass `<DeleteWithConfirmation>` as an item's content. A dialog
 * rendered inside a menu item dies when the menu closes, so the confirm never
 * showed. Unwrap it into a plain red item + a dialog owned by the table.
 */
export function resolve<T>(o: ContextOption<T>, row: T): Resolved | null {
  if (o.hidden?.(row)) return null;
  const content = typeof o.content === "function" ? o.content(row) : o.content;

  if (isValidElement(content) && content.type === DeleteWithConfirmation) {
    const p = (content as ReactElement<{ object: string; description?: string; onConfirm: () => void }>).props;
    return {
      key: o.key,
      destructive: true,
      node: (
        <>
          <Trash2 /> <Tx>Delete</Tx>
        </>
      ),
      confirm: {
        title: trNow("Delete this {what}?", { what: trNow(p.object) }),
        description: p.description ?? "This can't be undone.",
        action: "Delete",
        run: p.onConfirm,
      },
    };
  }

  const run = o.onClick ? () => o.onClick!(row) : undefined;
  return {
    key: o.key,
    node: content,
    destructive: o.variant === "destructive",
    run,
    confirm: o.confirm && run
      ? { title: o.confirm.title, description: o.confirm.description, action: o.confirm.action ?? "Confirm", run }
      : undefined,
  };
}

export function RowContextMenu<T>({
  row,
  options,
  onConfirm,
}: {
  row: T;
  options: ContextOption<T>[];
  onConfirm: (c: PendingConfirm) => void;
}) {
  const items = options.map((o) => resolve(o, row)).filter((x): x is Resolved => x !== null);
  const normal = items.filter((i) => !i.destructive);
  const danger = items.filter((i) => i.destructive);

  const render = (i: Resolved) => (
    <ContextMenuItem
      key={i.key}
      variant={i.destructive ? "destructive" : "default"}
      className="h-9 cursor-pointer gap-2.5 px-2.5 [&_svg]:size-4 [&_svg]:text-muted-foreground"
      onClick={(e) => e.stopPropagation()}
      onSelect={() => {
        if (i.confirm) onConfirm(i.confirm);
        else i.run?.();
      }}
    >
      {i.node}
    </ContextMenuItem>
  );

  return (
    <ContextMenuContent className="min-w-52 rounded-xl p-1">
      {normal.map(render)}
      {normal.length > 0 && danger.length > 0 && <ContextMenuSeparator />}
      {danger.map(render)}
    </ContextMenuContent>
  );
}

export function ConfirmDialog({
  pending,
  onClose,
}: {
  pending: PendingConfirm | null;
  onClose: () => void;
}) {
  const tr = useTr();
  return (
    <Dialog open={!!pending} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{pending && tr(pending.title)}</DialogTitle>
          {pending?.description && <DialogDescription>{tr(pending.description)}</DialogDescription>}
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="secondary" onClick={onClose}>{tr("Cancel")}</Button>
          <Button
            variant={pending?.action === "Delete" ? "destructive" : "default"}
            className={cn("min-w-24")}
            onClick={() => {
              pending?.run();
              onClose();
            }}
          >
            {pending && tr(pending.action)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


/** The ⋮ button: same items, order, look and confirm as the right-click menu. */
export function RowActionsButton<T>({
  row,
  options,
  onConfirm,
}: {
  row: T;
  options: ContextOption<T>[];
  onConfirm: (c: PendingConfirm) => void;
}) {
  const items = options.map((o) => resolve(o, row)).filter((x): x is Resolved => x !== null);
  const normal = items.filter((i) => !i.destructive);
  const danger = items.filter((i) => i.destructive);
  const tr = useTr();
  if (!items.length) return null;

  const render = (i: Resolved) => (
    <DropdownMenuItem
      key={i.key}
      variant={i.destructive ? "destructive" : "default"}
      className="h-9 cursor-pointer gap-2.5 px-2.5 [&_svg]:size-4 [&_svg]:text-muted-foreground data-[variant=destructive]:[&_svg]:text-destructive"
      onClick={(e) => e.stopPropagation()}
      onSelect={() => {
        if (i.confirm) onConfirm(i.confirm);
        else i.run?.();
      }}
    >
      {i.node}
    </DropdownMenuItem>
  );

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={tr("Actions")}
          className="size-8 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:ring-2"
          onClick={(e) => e.stopPropagation()}
        >
          <EllipsisVertical className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52 rounded-xl p-1" onClick={(e) => e.stopPropagation()}>
        {normal.map(render)}
        {normal.length > 0 && danger.length > 0 && <DropdownMenuSeparator />}
        {danger.map(render)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
