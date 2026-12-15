import { forwardRef } from "react";
import { format } from "date-fns";
import { Logo } from "@/components/logo";
import { getLogoSrc } from "@/lib/image";
import { cn } from "@/lib/utils";
import { AppConfig } from "@/features/app-config/types/app-config";
import { SaleResponseDto } from "@/features/sale/types/sale.dto";
import { PaymentType, StatusEnum } from "@/features/sale/types/sale";
import { convertSaleResponseDtoToSale, calculateTotalCost, calculateUnitItemTotalCost, getSubtotal } from "@/features/sale/utils/sale";
import { collateUnitItem } from "../utils/collate";
import { countOf, offOf, priceOf, sellByOf } from "@/features/pos/utils/sell-by";
import { baseLabel, tidy, toBase } from "@/features/restock/utils/amount";
import { Item } from "@/features/sale/types/item";
import { formatMoney } from "@/features/currency/utils/currency";

/** Oil reads in litres on paper however it was rung up; so does part of any other pack. */
const perLitre = (i: Item) => i.unit.product.variable || sellByOf(i) === "base";

/** A litre price can hold parts of a cent ($6.375). Print them, or qty × price misses the amount. */
const exactMoney = (cents: number) =>
  Number.isInteger(cents) ? formatMoney(cents) : `$${ (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 }) }`;

const shown = (s?: string | null) => (s && s.trim() && s.trim() !== "-" ? s : null);
const when = (d?: string) => (d ? format(new Date(d), "d MMM yyyy, h:mm a") : "—");

/** Two-language label: English, Khmer underneath. */
function L({ en, kh, className }: { en: string; kh: string; className?: string }) {
  return (
    <div className={cn("leading-tight", className)}>
      <div className="text-[10px] font-medium text-neutral-500">{en}</div>
      <div className="text-[9px] text-neutral-400">{kh}</div>
    </div>
  );
}

function Fact({ en, kh, children, mono }: { en: string; kh: string; children: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-[5px]">
      <L en={en} kh={kh} />
      <div className={cn("text-right text-[12px] font-medium text-neutral-900", mono && "font-mono text-[11.5px]")}>{children}</div>
    </div>
  );
}

function Tag({ children, tone }: { children: React.ReactNode; tone: "paid" | "held" | "plain" }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-[5px] px-2 text-[11px] font-semibold",
        tone === "paid" && "bg-[#E3F1E6] text-[#1F6B35]",
        tone === "held" && "bg-[#FBEFD6] text-[#8A5A12]",
        tone === "plain" && "bg-neutral-100 text-neutral-700"
      )}
    >
      {children}
    </span>
  );
}

/** The printed A4 invoice. Black on white, bilingual labels, every detail of the sale. */
export const InvoiceDocument = forwardRef<HTMLDivElement, { sale: SaleResponseDto; config: AppConfig }>(function InvoiceDocument({ sale: dto, config }, ref) {
  const sale = convertSaleResponseDtoToSale(dto);
  const items = collateUnitItem(sale.items);
  const services = sale.maintenance?.services ?? [];
  const subtotal = getSubtotal({ items: sale.items, maintenanceServices: services });
  const total = subtotal - sale.discount;
  const held = dto.status === StatusEnum.HOLD;
  const paid = held ? Math.min(dto.paidAmount ?? 0, total) : total;
  const owes = Math.max(0, total - paid);
  const v = dto.vehicle;
  const c = dto.customer;
  const odometer = dto.mileage ?? v?.mileage;
  const lineDiscounts = items.reduce((n, i) => n + (i.discount > 0 ? 1 : 0), 0) + services.reduce((n, s) => n + (s.discount > 0 ? 1 : 0), 0);
  let n = 0;

  return (
    <div ref={ref} data-invoice className="a4-page flex flex-col bg-white px-[14mm] py-[12mm] font-body text-neutral-900 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
      {/* Letterhead */}
      <header data-invoice-letterhead className="flex items-start justify-between gap-8">
        <div className="flex items-center gap-4">
          <Logo src={getLogoSrc(config)} className="h-16 w-auto" />
          <div>
            <div className="text-[20px] font-bold leading-tight tracking-tight">{config.branchNameEn}</div>
            <div className="mt-0.5 font-letterhead text-[11px] leading-snug">{config.branchNameKh}</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[30px] font-semibold leading-none tracking-tight">Invoice</div>
          <div className="mt-1 text-[11px] text-neutral-500">វិក្កយបត្រ</div>
          <div className="mt-3 inline-flex items-center gap-2 rounded-[8px] border border-neutral-900 px-2.5 py-1 font-mono text-[13px] font-semibold">
            {dto.id}
          </div>
        </div>
      </header>

      <div aria-hidden className="mt-5 h-[3px] w-full rounded-full bg-[#F2A900]" />
      <div className="grid grid-cols-2 gap-6 border-b border-neutral-200 py-3 text-[11px] leading-snug text-neutral-600">
        <div>
          <div>{config.addressEn}</div>
          <div className="mt-0.5 text-neutral-500">{config.addressKh}</div>
        </div>
        <div className="text-right">
          {config.phoneNumbers.filter(Boolean).join("  ·  ")}
        </div>
      </div>

      {/* Status strip */}
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5">
          <Tag tone={held ? "held" : "paid"}>{held ? (owes ? "Held · owes" : "Held") : "Paid"}</Tag>
          <Tag tone="plain">{dto.paymentType === PaymentType.BANK ? "Bank" : "Cash"}</Tag>
        </div>
        <div className="flex items-center gap-6 text-right">
          <div>
            <L en="Date" kh="កាលបរិច្ឆេទ" className="text-right" />
            <div className="text-[12px] font-medium">{when(dto.createdAt)}</div>
          </div>
          {held && dto.dueAt && (
            <div>
              <L en="Pay by" kh="បង់មុន" className="text-right" />
              <div className="text-[12px] font-semibold">{format(new Date(dto.dueAt), "d MMM yyyy")}</div>
            </div>
          )}
          <div>
            <L en="By" kh="អ្នកលក់" className="text-right" />
            <div className="text-[12px] font-medium">{dto.user?.username ?? "—"}</div>
          </div>
        </div>
      </div>

      {/* Parties */}
      <section className="mt-4 grid grid-cols-2 gap-4">
        <div className="rounded-[12px] border border-neutral-200 px-4 py-3">
          <div className="mb-1 text-[13px] font-semibold">Billed to <span className="ml-1 text-[11px] font-normal text-neutral-400">អតិថិជន</span></div>
          <Fact en="Name" kh="ឈ្មោះ">{shown(c?.name) ?? "Walk-in"}</Fact>
          <Fact en="Phone" kh="លេខទូរស័ព្ទ">{shown(c?.contact) ?? "—"}</Fact>
          <Fact en="Address" kh="អាសយដ្ឋាន">{shown(c?.address) ?? "—"}</Fact>
        </div>
        <div className="rounded-[12px] border border-neutral-200 px-4 py-3">
          <div className="mb-1 text-[13px] font-semibold">Vehicle <span className="ml-1 text-[11px] font-normal text-neutral-400">យានយន្ត</span></div>
          <Fact en="Make and model" kh="ម៉ាក និងម៉ូដែល">{shown(v?.makeAndModel) ?? "—"}</Fact>
          <Fact en="Plate" kh="ស្លាកលេខ" mono>{shown(v?.plateNumber) ?? "—"}</Fact>
          <Fact en="Odometer" kh="គីឡូម៉ែត្រ">{odometer ? `${odometer.toLocaleString()} km` : "—"}</Fact>
          {(shown(v?.vinNo) || shown(v?.engineNo)) && (
            <Fact en="VIN · engine no." kh="លេខតួ · លេខម៉ាស៊ីន" mono>
              {[shown(v?.vinNo), shown(v?.engineNo)].filter(Boolean).join(" · ")}
            </Fact>
          )}
        </div>
      </section>

      {/* Lines */}
      <table data-invoice-lines className="mt-5 w-full border-collapse text-[12px]">
        {/* printed once: column titles do not repeat on later pages */}
        <thead data-repeat="none" className="[display:table-row-group]">
          <tr className="border-b-2 border-neutral-900 text-left align-bottom">
            <th className="w-8 pb-2 pr-2 font-normal"><L en="No." kh="ល.រ" /></th>
            <th className="pb-2 pr-2 font-normal"><L en="Item or service" kh="មុខទំនិញ" /></th>
            <th className="pb-2 pr-2 text-right font-normal"><L en="Qty" kh="បរិមាណ" className="text-right" /></th>
            <th className="pb-2 pr-2 text-right font-normal"><L en="Price" kh="ថ្លៃឯកតា" className="text-right" /></th>
            {lineDiscounts > 0 && <th className="pb-2 pr-2 text-right font-normal"><L en="Off" kh="បញ្ចុះតម្លៃ" className="text-right" /></th>}
            <th className="pb-2 text-right font-normal"><L en="Amount" kh="ថ្លៃទំនិញ" className="text-right" /></th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id} className="border-b border-neutral-200 align-top [break-inside:avoid]">
              <td className="py-2 pr-2 tabular-nums text-neutral-500">{++n}</td>
              <td className="py-2 pr-2">
                <div className="font-medium">{i.unit.product.name}</div>
                <div className="text-[10.5px] text-neutral-500">
                  {shown(i.unit.product.identifier)}
                </div>
              </td>
              <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums">
                {perLitre(i) ? `${toBase(i.quantity)} ${baseLabel(i.unit)}` : `${countOf(i)} ${tidy(i.unit.name)}`}
              </td>
              <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums">
                {i.unit.product.variable ? exactMoney(i.price) : formatMoney(priceOf(i))}
                {perLitre(i) && <span className="text-neutral-500"> /{baseLabel(i.unit)}</span>}
              </td>
              {lineDiscounts > 0 && (
                <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums text-neutral-600">{i.discount > 0 ? `−${i.unit.product.variable ? exactMoney(i.discount) : formatMoney(offOf(i))}` : "—"}</td>
              )}
              <td className="whitespace-nowrap py-2 text-right font-semibold tabular-nums">{formatMoney(calculateUnitItemTotalCost(i.price, i.discount, i))}</td>
            </tr>
          ))}
          {services.length > 0 && (
            <tr>
              <td colSpan={lineDiscounts > 0 ? 6 : 5} className="pb-1 pt-3 text-[11px] font-semibold text-neutral-500">
                Services <span className="font-normal text-neutral-400">សេវាកម្ម</span>
              </td>
            </tr>
          )}
          {services.map((s) => (
            <tr key={s.service.id} className="border-b border-neutral-200 align-top [break-inside:avoid]">
              <td className="py-2 pr-2 tabular-nums text-neutral-500">{++n}</td>
              <td className="py-2 pr-2 font-medium">{s.service.name}</td>
              <td className="py-2 pr-2 text-right tabular-nums">1</td>
              <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums">{formatMoney(s.price)}</td>
              {lineDiscounts > 0 && (
                <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums text-neutral-600">{s.discount > 0 ? `−${formatMoney(s.discount)}` : "—"}</td>
              )}
              <td className="whitespace-nowrap py-2 text-right font-semibold tabular-nums">{formatMoney(calculateTotalCost(s.price, s.discount, 1))}</td>
            </tr>
          ))}
          {!items.length && !services.length && (
            <tr>
              <td colSpan={lineDiscounts > 0 ? 6 : 5} className="py-6 text-center text-neutral-400">No items</td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Totals */}
      <section className="mt-4 flex justify-end [break-inside:avoid]">
        <div className="w-[78mm] text-[12px]">
          <div className="flex justify-between py-1">
            <L en="Subtotal" kh="សរុបរង" />
            <span className="tabular-nums">{formatMoney(subtotal)}</span>
          </div>
          {sale.discount > 0 && (
            <div className="flex justify-between py-1">
              <L en="Discount" kh="បញ្ចុះតម្លៃ" />
              <span className="tabular-nums">−{formatMoney(sale.discount)}</span>
            </div>
          )}
          <div className="mt-1 flex items-end justify-between border-t-2 border-neutral-900 pt-2">
            <L en="Total" kh="សរុប" className="[&>div:first-child]:text-[12px] [&>div:first-child]:font-semibold [&>div:first-child]:text-neutral-900" />
            <span className="text-[24px] font-bold leading-none tracking-tight tabular-nums">{formatMoney(total)}</span>
          </div>
          {held && (
            <>
              <div className="mt-2 flex justify-between py-1">
                <L en="Paid" kh="បានបង់" />
                <span className="tabular-nums">{formatMoney(paid)}</span>
              </div>
              <div className="flex items-center justify-between rounded-[8px] bg-[#FBEFD6] px-2.5 py-1.5">
                <L en="Balance due" kh="នៅជំពាក់" className="[&>div:first-child]:font-semibold [&>div:first-child]:text-[#8A5A12]" />
                <span className="text-[15px] font-bold tabular-nums text-[#8A5A12]">{formatMoney(owes)}</span>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Signatures */}
      <footer className="mt-auto pt-16 [break-inside:avoid]">
        <div className="grid grid-cols-3 gap-10 text-center">
          {[
            ["Salesperson", "អ្នកលក់"],
            ["Mechanic", "ជាងជួសជុល"],
            ["Customer", "អតិថិជន"],
          ].map(([en, kh]) => (
            <div key={en} className="border-t border-neutral-900 pt-2">
              <div className="text-[11px] font-medium">{en}</div>
              <div className="text-[9px] text-neutral-500">{kh}</div>
            </div>
          ))}
        </div>
        <div className="mt-8 flex justify-between border-t border-neutral-200 pt-2 text-[9.5px] text-neutral-400">
          <span>{config.branchNameEn}</span>
          <span className="font-mono">{dto.id}</span>
        </div>
      </footer>
    </div>
  );
});
