import { Unit } from "@/features/unit/types/unit";

export interface Item {
  id: string;
  price: number;
  quantity: number;
  discount: number;
  unit: Unit;
  /** Size the stock is taken from when it isn't `unit` itself: litres poured from a drum. */
  stockUnit?: Unit | null;
  /** What the line counts while it is being edited. Not saved: see `sellByOf`. */
  by?: SellBy;
}

/** The size itself (a bottle) or its base unit (a litre). */
export type SellBy = "pack" | "base";
