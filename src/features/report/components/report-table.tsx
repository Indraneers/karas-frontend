import { ChevronRight } from "lucide-react";
import { formatMoney } from "@/features/currency/utils/currency";
import { T, useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ReportScope } from "../types/report";
import { ProductGroup, SubcategoryGroup, sizeQuantity } from "../utils/report";

const qty = (p: ProductGroup) => {
  const v = p.quantity / 1000;
  return `${ Number.isInteger(v) ? v.toLocaleString("en-US") : v.toLocaleString("en-US", { maximumFractionDigits: 1 }) } ${ p.baseUnit }`;
};

/**
 * Subcategory headings, a row per product, its sizes in a line under the name.
 * Tapping a heading or a product narrows the whole report (chart included) to it.
 */
export function ReportTable({ groups, total, onScope }: {
  groups: SubcategoryGroup[];
  total: number;
  onScope: (s: ReportScope) => void;
}) {
  const tr = useTr();
  const share = (amount: number) => (total > 0 ? amount / total : 0);

  return (
    <div className="border-t">
      <div className="grid grid-cols-[1fr_auto_auto] gap-x-6 border-b px-4 py-2 text-[12px] font-medium text-muted-foreground lg:grid-cols-[1fr_110px_70px_120px] lg:px-6">
        <span><T>Item</T></span>
        <span className="hidden text-right lg:block"><T>Quantity</T></span>
        <span className="text-right"><T>Lines</T></span>
        <span className="text-right"><T>Amount</T></span>
      </div>
      {groups.map((g) => (
        <section key={g.subcategoryId} className="break-inside-avoid-page">
          <button
            type="button"
            onClick={() => onScope({ subcategoryId: g.subcategoryId })}
            title={tr("Only {name}", { name: g.subcategoryName })}
            className="group grid w-full grid-cols-[1fr_auto] items-baseline gap-x-6 bg-secondary/50 px-4 pb-2 pt-4 text-left hover:bg-secondary lg:px-6"
          >
            <span className="min-w-0">
              <span className="text-[15px] font-semibold">{g.subcategoryName}</span>
              <span className="ml-2 text-[12px] text-muted-foreground">{g.categoryName}</span>
            </span>
            <span className="text-[15px] font-semibold tabular-nums">
              {formatMoney(g.amount)}
              <span className="ml-2 text-[12px] font-medium text-muted-foreground">{Math.round(share(g.amount) * 100)}%</span>
            </span>
          </button>
          {g.products.map((p) => (
            <button
              key={p.productId}
              type="button"
              onClick={() => onScope({ productId: p.productId })}
              className="group relative grid w-full grid-cols-[1fr_auto_auto] items-start gap-x-6 border-b px-4 py-3 text-left transition-colors hover:bg-secondary/60 lg:grid-cols-[1fr_110px_70px_120px] lg:px-6"
            >
              {/* share of the period's total, a quiet bar under the row */}
              <span aria-hidden className="absolute bottom-0 left-0 h-[2px] bg-foreground/15" style={{ width: `${ Math.max(share(p.amount) * 100, 0.5) }%` }} />
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-[15px] font-medium">
                  <span className="truncate">{p.productName}</span>
                  {p.identifier && <span className="shrink-0 text-[13px] font-normal text-muted-foreground">{p.identifier}</span>}
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 print:hidden" />
                </span>
                <span className="mt-0.5 block text-[13px] text-muted-foreground">
                  {p.sizes.map((s, i) => (
                    <span key={s.unitId}>
                      {i > 0 && <span className="mx-1.5 text-foreground/25">·</span>}
                      <span className="text-foreground/75">{sizeQuantity(s)}</span>
                      {p.sizes.length > 1 && <span className="ml-1 tabular-nums">{formatMoney(s.amount)}</span>}
                    </span>
                  ))}
                </span>
              </span>
              <span className="hidden text-right text-[14px] tabular-nums text-foreground/80 lg:block">{qty(p)}</span>
              <span className="text-right text-[14px] tabular-nums text-muted-foreground">{p.lines}</span>
              <span className={cn("text-right text-[15px] font-semibold tabular-nums", p.amount === 0 && "text-muted-foreground")}>{formatMoney(p.amount)}</span>
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}
