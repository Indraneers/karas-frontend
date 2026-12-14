import { ReactElement } from "react";

export interface Options<TData> {
  key: string | number;
  content: ReactElement | ((value: TData) => ReactElement);
  onClick?: (value: TData) => void;
  /** Red item, set apart by a separator. */
  variant?: "destructive";
  /** Hide for rows where it makes no sense (e.g. "Mark paid" on a paid sale). */
  hidden?: (value: TData) => boolean;
  /** Ask before running onClick. The dialog lives outside the menu. */
  confirm?: { title: string; description?: string; action?: string };
}

export type ContextOption<TData> = Options<TData>;
export type DropdownActionItem<TData> = Options<TData>;
