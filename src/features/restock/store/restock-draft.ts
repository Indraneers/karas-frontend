import { create } from "zustand";
import { v4 as uuid } from "uuid";
import { persist } from "zustand/middleware";
import { Unit } from "@/features/unit/types/unit";
import { packSize } from "../utils/amount";
import { RestockItemRequestDto } from "../types/restock-item.dto";
import { StockUpdate } from "../types/stock-update.enum";

/** in: a delivery. out: used or lost. count: what is really on the shelf. */
export type Mode = "in" | "out" | "count";
export type OutReason = StockUpdate.DEDUCT | StockUpdate.LOST;

export interface Line {
  unit: Unit;
  /** Thousandths of the base unit; null until something is typed. */
  raw: number | null;
}

interface RestockDraft {
  mode: Mode;
  reason: OutReason;
  note: string;
  /** Each mode keeps its own list, so a half-done count survives a delivery. */
  lines: Record<Mode, Line[]>;
  setMode: (mode: Mode) => void;
  setReason: (reason: OutReason) => void;
  setNote: (note: string) => void;
  /** Tap: adds one more. In a count it only opens the line, blank. */
  tap: (unit: Unit) => void;
  /** Keyboard: opens the line without changing what is already there. */
  open: (unit: Unit) => void;
  setRaw: (unitId: string, raw: number | null) => void;
  remove: (unitId: string) => void;
  setLines: (mode: Mode, lines: Line[]) => void;
  /** One id per list. Kept until it is saved, so a retry can't add it twice. */
  requestIds: Record<Mode, string>;
  renewRequestId: (mode: Mode) => void;
}

const empty = (): Record<Mode, Line[]> => ({ in: [], out: [], count: [] });

/** The list being typed. Saved on the device so a reload or a flat iPad loses nothing. */
export const useRestockDraft = create<RestockDraft>()(
  persist(
    (set) => {
      const edit = (fn: (lines: Line[], mode: Mode) => Line[]) =>
        set((s) => ({ lines: { ...s.lines, [s.mode]: fn(s.lines[s.mode], s.mode) } }));
      const add = (unit: Unit, more: boolean) =>
        edit((lines, mode) => {
          const one = mode === "count" ? null : packSize(unit);
          if (!lines.some((l) => l.unit.id === unit.id)) return [...lines, { unit, raw: one }];
          if (!more || one === null) return lines;
          return lines.map((l) => (l.unit.id === unit.id ? { ...l, raw: (l.raw ?? 0) + one } : l));
        });

      return {
        mode: "in",
        reason: StockUpdate.DEDUCT,
        note: "",
        lines: empty(),
        requestIds: { in: uuid(), out: uuid(), count: uuid() },
        renewRequestId: (mode) => set((s) => ({ requestIds: { ...s.requestIds, [mode]: uuid() } })),
        setMode: (mode) => set({ mode }),
        setReason: (reason) => set({ reason }),
        setNote: (note) => set({ note }),
        tap: (unit) => add(unit, true),
        open: (unit) => add(unit, false),
        setRaw: (id, raw) => edit((lines) => lines.map((l) => (l.unit.id === id ? { ...l, raw } : l))),
        remove: (id) => edit((lines) => lines.filter((l) => l.unit.id !== id)),
        setLines: (mode, lines) => set((s) => ({ lines: { ...s.lines, [mode]: lines } }))
      };
    },
    { name: "karas-restock-draft" }
  )
);

/** A line that can't be saved yet: blank, or zero where zero means nothing. */
export const isBlank = (l: Line, mode: Mode) => l.raw === null || (mode !== "count" && l.raw === 0);

/** Stock after this line is saved. */
export function stockAfter(l: Line, mode: Mode, now: number) {
  if (l.raw === null) return now;
  return mode === "count" ? l.raw : mode === "in" ? now + l.raw : now - l.raw;
}

export function toItems(lines: Line[], mode: Mode, reason: OutReason): RestockItemRequestDto[] {
  const status = mode === "in" ? StockUpdate.RESTOCK : mode === "out" ? reason : StockUpdate.COUNT;
  return lines
    .filter((l) => !isBlank(l, mode))
    .map((l) => ({ unitId: l.unit.id, quantity: l.raw as number, status }));
}
