import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useTr } from "@/lib/i18n";

/**
 * The doop "Tray": one floating liquid-glass sheet whose height springs to fit
 * each step while the content slides in. Used for customer → vehicle → pay.
 */
export function GlassTray({
  open,
  onOpenChange,
  kicker,
  title,
  onBack,
  stepKey,
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kicker?: React.ReactNode;
  title: React.ReactNode;
  onBack?: () => void;
  /** changes per step; drives the slide-in */
  stepKey?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const tr = useTr();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "top-[12vh] translate-y-0 gap-0 overflow-hidden rounded-[30px] p-0 sm:max-w-[440px]",
          "bg-card/72 ring-1 ring-white/70 dark:ring-white/10 backdrop-blur-2xl backdrop-saturate-[1.8]",
          "shadow-[0_30px_90px_-24px_rgba(18,18,17,.45),inset_0_1px_0_rgba(255,255,255,.7)] dark:shadow-[0_30px_90px_-24px_rgba(0,0,0,.8)]",
          className
        )}
      >
        <div className="flex items-start gap-2 px-6 pt-6">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={tr("Back")}
              className="-ml-2 mt-1 grid size-9 shrink-0 place-items-center rounded-full hover:bg-foreground/5"
            >
              <ArrowLeft className="size-4" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <DialogDescription className={cn("truncate text-xs", !kicker && "sr-only")}>{kicker || tr("Tray")}</DialogDescription>
            <DialogTitle className="text-xl font-semibold tracking-tight">{title}</DialogTitle>
          </div>
          <DialogClose
            aria-label={tr("Close")}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground/[0.06] text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
          >
            <X className="size-4" />
          </DialogClose>
        </div>
        <AutoHeight>
          <div key={stepKey} className="flex flex-col gap-5 px-6 pb-6 pt-5 animate-in fade-in slide-in-from-right-3 duration-200">
            {children}
          </div>
        </AutoHeight>
      </DialogContent>
    </Dialog>
  );
}

/** Animates its height to whatever the child needs (the tray "springs"). */
function AutoHeight({ children }: { children: React.ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [h, setH] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.offsetHeight));
    ro.observe(el);
    setH(el.offsetHeight);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      style={{ height: h }}
      className="max-h-[min(76vh,680px)] overflow-y-auto transition-[height] duration-300 ease-[cubic-bezier(.2,.9,.25,1.15)] motion-reduce:transition-none"
    >
      <div ref={inner}>{children}</div>
    </div>
  );
}
