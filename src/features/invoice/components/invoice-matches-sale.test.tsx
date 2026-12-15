import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { makeAppConfig, makeProduct, makeSaleResponseDto, makeUnitResponseDto } from "@/test/fixtures";
import { ItemResponseDto } from "@/features/sale/types/item.dto";
import { convertItemDtoToItem, getTotal } from "@/features/sale/utils/sale";
import { withCount, withOff, withPrice, withSellBy } from "@/features/pos/utils/sell-by";
import { Item } from "@/features/sale/types/item";
import { InvoiceDocument } from "./invoice-document";

/*
 * What the customer holds must be what was sold. Line shapes come from real sales
 * (sizes, prices and counts only, no customers).
 */

const oil = (id: string, name: string, toBaseUnit: number, product: string) =>
  makeUnitResponseDto({ id, name, toBaseUnit, product: makeProduct({ id: product, name: product, identifier: "", variable: true, baseUnit: "L" }) });
const thing = (id: string, name: string, toBaseUnit = 1000) =>
  makeUnitResponseDto({ id, name, toBaseUnit, product: makeProduct({ id: `p-${ id }`, name: `p-${ id }`, identifier: "", variable: false, baseUnit: "L" }) });

const dieselLitre = oil("d1", "Liter", 1000, "DIESEL");
const dieselBottle = oil("d5", "Bottle", 5000, "DIESEL");
const gearDrum = oil("g208", "Drum", 208000, "GEAR");
const ci4Bottle = thing("ci4", "Bottle", 4000);
const ci4Drum = thing("ci4-drum", "Drum", 208000);
const treatment = thing("treat", "Liter");
const filter = thing("filter", "Oil Filter");
const cleaner = thing("cleaner", "Bottle");
const noSize = thing("zero", "Bottle", 0);

let n = 0;
const line = (unit: ItemResponseDto["unit"], quantity: number, price: number, discount = 0): ItemResponseDto =>
  ({ id: `line-${ ++n }`, unit, quantity, price, discount });

const number = (text: string) => Number(text.replace(/[^\d.]/g, ""));

/** Prints the sale and reads the paper back. */
function print(items: ItemResponseDto[], discount = 0) {
  const { container, unmount } = render(<InvoiceDocument sale={makeSaleResponseDto({ items, discount })} config={makeAppConfig()} />);
  const hasOff = [...container.querySelectorAll("thead th")].length === 6;
  const rows = [...container.querySelectorAll("tbody tr")].map((tr) => {
    const c = [...tr.querySelectorAll("td")].map((td) => td.textContent ?? "");
    return { name: c[1], qty: c[2], price: c[3], off: hasOff ? c[4] : "—", amount: c[c.length - 1] };
  });
  const value = (label: string) => {
    const l = [...container.querySelectorAll("div")].find((d) => d.children.length === 0 && d.textContent === label);
    return l ? number(l.parentElement!.parentElement!.lastElementChild!.textContent!) : null;
  };
  const out = { rows, subtotal: value("Subtotal")!, total: value("Total")! };
  unmount();
  return out;
}

/** qty × (price − off) is the amount, rows add up, and the total is what the cart said. */
function expectItAddsUp(items: ItemResponseDto[], discount = 0) {
  const paper = print(items, discount);
  for (const r of paper.rows) {
    const off = r.off === "—" ? 0 : number(r.off);
    // Off half a cent at most: packs print a price rounded to the cent.
    expect(number(r.qty) * (number(r.price) - off), `${ r.qty } × ${ r.price } ${ r.off }`).toBeCloseTo(number(r.amount), 2);
  }
  expect(paper.rows.reduce((s, r) => s + number(r.amount), 0)).toBeCloseTo(paper.subtotal, 5);
  const cart = getTotal({ items: items.map(convertItemDtoToItem), maintenanceServices: [], discount });
  expect(Math.round(paper.total * 100)).toBe(cart);
  return paper;
}

describe("invoice: reads the way the shop's invoices do", () => {
  it("oil in litres, the same oil at one price on one row", () => {
    const { rows, total } = expectItAddsUp([
      line(dieselLitre, 8000, 1600, 320),
      line(cleaner, 1000, 1500, 300),
      line(filter, 1000, 3500),
      line(dieselLitre, 2000, 1600, 320),
    ]);
    expect(rows.map((r) => [r.qty, r.price, r.off, r.amount])).toEqual([
      ["10 L", "$16.00 /L", "−$3.20", "$128.00"],
      ["1 Bottle", "$15.00", "−$3.00", "$12.00"],
      ["1 Oil Filter", "$35.00", "—", "$35.00"],
    ]);
    expect(total).toBe(175);
  });

  it("everything else by its size, parts included", () => {
    const { rows, total } = expectItAddsUp([line(ci4Bottle, 52000, 700), line(treatment, 750, 4800), line(filter, 2000, 2500)]);
    expect(rows.map((r) => [r.qty, r.amount])).toEqual([["13 Bottle", "$91.00"], ["0.75 Liter", "$36.00"], ["2 Oil Filter", "$50.00"]]);
    expect(total).toBe(177);
  });

  it("a bottle of oil and loose litres of it are one row", () => {
    const { rows } = expectItAddsUp([line(dieselBottle, 5000, 1500), line(dieselLitre, 1500, 1500)]);
    expect(rows.map((r) => r.qty)).toEqual(["6.5 L"]);
  });

  it("the same oil at another price or discount keeps its own row", () => {
    expect(expectItAddsUp([line(dieselLitre, 1000, 1500), line(dieselLitre, 1000, 1600), line(dieselLitre, 1000, 1500, 100)]).rows).toHaveLength(3);
  });
});

describe("invoice: every line adds up", () => {
  it.each([
    ["7 L from a 5 L bottle", line(dieselBottle, 7000, 1500), "$105.00"],
    ["10 L out of a drum", line(gearDrum, 10000, 1500), "$150.00"],
    ["a whole drum", line(ci4Drum, 208000, 85000), "$850.00"],
    ["a free bottle", line(cleaner, 1000, 0), "$0.00"],
    ["a size saved as 0", line(noSize, 3000, 1250), "$37.50"],
    ["all of it off", line(filter, 1000, 2500, 2500), "$0.00"],
    ["over a thousand dollars", line(dieselLitre, 100000, 1600), "$1,600.00"],
  ])("%s", (_, item, amount) => {
    expect(expectItAddsUp([item]).rows[0].amount).toBe(amount);
  });

  it("with money off the whole sale", () => {
    expect(expectItAddsUp([line(thing("set", "SET"), 1000, 19500, 3900), line(dieselLitre, 4000, 1000)], 1600).total).toBe(180);
  });
});

describe("invoice: matches what was typed in the cart", () => {
  const start = (unit: ItemResponseDto["unit"]): Item => convertItemDtoToItem(line(unit, unit.toBaseUnit || 1000, unit.price));
  const saved = (i: Item): ItemResponseDto => ({ id: i.id, unit: i.unit as ItemResponseDto["unit"], quantity: i.quantity, price: i.price, discount: i.discount });

  it("a bottle price that doesn't divide into litres still adds up", () => {
    const { rows } = expectItAddsUp([saved(withPrice(start(oil("c4", "Can", 4000, "GOLD")), 2550))]);
    expect(rows[0]).toMatchObject({ qty: "4 L", price: "$6.375 /L", amount: "$25.50" });
  });

  it.each([[3, 1000], [3, 1099], [2, 1234], [7, 999]])("%i bottles of 3 L at %i cents each", (count, cents) => {
    const item = saved(withCount(withPrice(start(oil("j3", "Jug", 3000, "JUG")), cents), count));
    expect(expectItAddsUp([item]).total).toBe((count * cents) / 100);
  });

  it("litres, a price and some off", () => {
    const item = withOff(withPrice(withCount(withSellBy(start(dieselBottle), "base"), 7), 1500), 250);
    expect(expectItAddsUp([saved(item)]).total).toBe(87.5);
  });

  it("part litres that round apart are not merged into a row that is a cent out", () => {
    const jug = withPrice(start(oil("j3", "Jug", 3000, "JUG")), 1000);
    const half = { ...jug, quantity: 500 };
    expectItAddsUp([saved(half), { ...saved(half), id: "other" }, { ...saved(half), id: "third" }]);
  });
});
