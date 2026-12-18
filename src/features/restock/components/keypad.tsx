import type { ReactNode } from "react";
import { Delete } from "lucide-react";
import { T, useTr } from "@/lib/i18n";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"];

/**
 * Big number keys for touch screens, in the panel instead of the iPad keyboard
 * so the list stays in view. Types into whichever amount box has the cursor.
 *
 * The black button closes the keypad ("Done"), unless an action is given: then
 * it does that instead (e.g. "Save" once everything has an amount).
 */
export function Keypad({ open, action }: { open: boolean; action?: KeypadAction }) {
  const tr = useTr();
  if (!open) return null;
  return (
    <div
      // keeps the cursor in the amount box
      onPointerDown={(e) => e.preventDefault()}
      onMouseDown={(e) => e.preventDefault()}
      className="hidden shrink-0 border-t px-6 pb-6 pt-4 pointer-coarse:block animate-in slide-in-from-bottom-4 fade-in duration-200"
    >
      <div className="grid grid-cols-3 gap-1.5">
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            tabIndex={-1}
            aria-label={k === "⌫" ? tr("Delete") : undefined}
            onClick={() => press(k)}
            className="grid h-14 touch-manipulation select-none place-items-center rounded-2xl bg-secondary text-2xl font-medium transition-transform active:scale-95"
          >
            {k === "⌫" ? <Delete className="size-6" strokeWidth={1.8} /> : k}
          </button>
        ))}
      </div>
      <button
        type="button"
        tabIndex={-1}
        disabled={action?.disabled}
        onClick={() => (action ? action.onPress() : (document.activeElement as HTMLElement | null)?.blur())}
        className="mt-3 h-14 w-full rounded-full bg-foreground text-base font-semibold text-background active:scale-[0.98] disabled:opacity-40"
      >
        {action ? action.label : <T>Done</T>}
      </button>
    </div>
  );
}

export interface KeypadAction {
  label: ReactNode;
  onPress: () => void;
  disabled?: boolean;
}

function press(key: string) {
  const box = document.activeElement;
  if (!(box instanceof HTMLInputElement)) return;
  const start = box.selectionStart ?? box.value.length;
  const end = box.selectionEnd ?? start;
  if (key === "⌫") box.setRangeText("", start === end ? Math.max(0, start - 1) : start, end, "end");
  else box.setRangeText(key, start, end, "end");
  box.dispatchEvent(new Event("input", { bubbles: true }));
}
