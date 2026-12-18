import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeItem, makeProduct, makeService, makeUnit } from "@/test/fixtures";
import { Item } from "@/features/sale/types/item";
import { usePosStore } from "@/features/pos/store/pos";
import { CartPanel } from "./cart-panel";
import { VehicleType } from "@/features/vehicle/types/vehicle";

// These pull in the router, react-query and the API; the cart itself does not need them.
vi.mock("@/features/order-detail/components/pos-actions", () => ({ POSActions: () => null }));
vi.mock("./contact-tray", () => ({ ContactTray: () => null }));
vi.mock("@/features/order-detail/components/vehicle-sheet", () => ({ VehicleSheet: () => null }));

const store = () => usePosStore.getState();

const bottle = makeUnit({
  id: "bottle",
  name: "1 L bottle",
  price: 214850,
  toBaseUnit: 1000,
  product: makeProduct({ id: "p-bottle", name: "Castrol GTX 1L" }),
});

// 4 L can of a bulk oil priced per litre: $6.00/L, so $24.00 each.
const can4L = makeUnit({
  id: "can-4l",
  name: "4 L can",
  price: 600,
  toBaseUnit: 4000,
  product: makeProduct({ id: "bulk-oil", name: "Shell Helix Bulk", variable: true, baseUnit: "L" }),
});

// 3 L of a bulk oil: 1 each / 3 does not divide evenly.
const jug3L = makeUnit({
  id: "jug-3l",
  name: "3 L jug",
  price: 500,
  toBaseUnit: 3000,
  product: makeProduct({ id: "bulk-oil-2", name: "Bulk 15W", variable: true, baseUnit: "L" }),
});

function addLine(overrides: Partial<Item>) {
  act(() => store().addItem(makeItem(overrides)));
}

function renderCart() {
  return render(<CartPanel handlePayment={vi.fn()} />);
}

const line = () => screen.getByRole("listitem");
const item = (id = "a") => store().items.find((i) => i.id === id)!;

beforeEach(() => {
  localStorage.clear();
  store().resetPos();
  store().setServiceSelectorItems([]);
});

describe("CartPanel: line", () => {
  it("shows the product name and the line total", () => {
    addLine({ id: "a", unit: bottle, price: 214850, quantity: 2000 });
    renderCart();

    expect(within(line()).getByText("Castrol GTX 1L")).toBeInTheDocument();
    expect(within(line()).getByText("$4,297.00")).toBeInTheDocument();
  });

  it("shows the size for variable products and the line total from the per-litre price", () => {
    addLine({ id: "a", unit: can4L, price: 600, quantity: 8000 });
    renderCart();

    expect(within(line()).getByText("Shell Helix Bulk")).toBeInTheDocument();
    expect(within(line()).getByText("4 L can · 4 L")).toBeInTheDocument();
    expect(within(line()).getByText("$48.00")).toBeInTheDocument();
  });

  it("shows an empty-cart hint with no lines", () => {
    renderCart();
    expect(screen.getByText("Tap a product to add it.")).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });
});

describe("CartPanel: Each and Off boxes", () => {
  const box = (name: string) => screen.getByRole("textbox", { name });

  it("show dollars and cents at rest", () => {
    addLine({ id: "a", unit: bottle, price: 214850, discount: 0, quantity: 1000 });
    renderCart();
    expect(box("Price each")).toHaveValue("2148.50");
    expect(box("Off each")).toHaveValue("0.00");
  });

  it("show each = price * toBaseUnit / 1000 for variable products", () => {
    addLine({ id: "a", unit: can4L, price: 600, discount: 25, quantity: 4000 });
    renderCart();
    expect(box("Price each")).toHaveValue("24.00");
    expect(box("Off each")).toHaveValue("1.00");
  });

  it("typing the price sets it, and it reads as money again after", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: bottle, price: 214850, quantity: 1000 });
    renderCart();

    await user.clear(box("Price each"));
    expect(box("Price each")).toHaveValue("");
    await user.type(box("Price each"), "2000.5");
    expect(item().price).toBe(200050);
    expect(box("Price each")).toHaveValue("2000.5");
    await user.tab();
    expect(box("Price each")).toHaveValue("2000.50");
  });

  it("typing Each on a variable product stores the price per base unit (each / factor)", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: can4L, price: 600, quantity: 4000 });
    renderCart();

    const input = screen.getByRole("textbox", { name: "Price each" });
    await user.clear(input);
    await user.type(input, "25.50");

    expect(item().price).toBe(637.5);
    // line total rounds once: 637.5 c/L * 4 L = $25.50 exactly
    expect(within(line()).getAllByText("$25.50").length).toBeGreaterThan(0);
  });

  it("the per-base price is rounded to 4 decimals", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: jug3L, price: 500, quantity: 3000 });
    renderCart();

    const input = screen.getByRole("textbox", { name: "Price each" });
    await user.clear(input);
    await user.type(input, "10");

    expect(item().price).toBe(333.3333);
    expect(within(line()).getAllByText("$10.00").length).toBeGreaterThan(0);
  });

  it("typing Off sets the discount per base unit", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: can4L, price: 600, quantity: 4000 });
    renderCart();

    const input = screen.getByRole("textbox", { name: "Off each" });
    await user.clear(input);
    await user.type(input, "4");

    expect(item().discount).toBe(100);
    expect(within(line()).getByText("$20.00")).toBeInTheDocument();
  });

  it("Off is capped at the price", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: makeUnit({ id: "u", price: 1250 }), price: 1250, quantity: 1000 });
    renderCart();

    const input = screen.getByRole("textbox", { name: "Off each" });
    await user.clear(input);
    await user.type(input, "20");

    expect(item().discount).toBe(1250);
  });

  it("lowering Each below Off pulls Off down with it", async () => {
    addLine({ id: "a", unit: makeUnit({ id: "u", price: 1250 }), price: 1250, discount: 1000, quantity: 1000 });
    renderCart();

    // one change straight to $5 (a clear first would pass through $0 and zero the Off)
    fireEvent.change(screen.getByRole("textbox", { name: "Price each" }), { target: { value: "5" } });

    expect(item().price).toBe(500);
    expect(item().discount).toBe(500);
  });
});

describe("CartPanel: reset to list price", () => {
  const reset = () => screen.queryByRole("button", { name: "Back to list price" });

  it("is hidden when the line is at list price with no discount", () => {
    addLine({ id: "a", unit: bottle, price: bottle.price, discount: 0 });
    renderCart();
    expect(reset()).not.toBeInTheDocument();
  });

  it("appears when the price changed, and shows the list price", () => {
    addLine({ id: "a", unit: bottle, price: 200000, discount: 0 });
    renderCart();
    expect(reset()).toBeInTheDocument();
    expect(within(line()).getByText(/list \$2,148\.50/)).toBeInTheDocument();
  });

  it("appears when there is an Off amount", () => {
    addLine({ id: "a", unit: bottle, price: bottle.price, discount: 100 });
    renderCart();
    expect(reset()).toBeInTheDocument();
  });

  it("resets both price and Off", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: bottle, price: 200000, discount: 500 });
    renderCart();

    await user.click(reset()!);

    expect(item()).toMatchObject({ price: 214850, discount: 0 });
    expect(reset()).not.toBeInTheDocument();
  });
});

describe("CartPanel: stepper", () => {
  it("More and Less change the count", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: bottle, price: bottle.price, quantity: 1000 });
    renderCart();

    await user.click(screen.getByRole("button", { name: "More" }));
    expect(item().quantity).toBe(2000);
    expect(screen.getByRole("textbox", { name: "Quantity" })).toHaveValue("2");

    await user.click(screen.getByRole("button", { name: "Less" }));
    expect(item().quantity).toBe(1000);
  });

  it("Less at 1 removes the line", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: bottle, price: bottle.price, quantity: 1000 });
    renderCart();

    await user.click(screen.getByRole("button", { name: "Less" }));

    expect(store().items).toEqual([]);
    expect(screen.getByText("Tap a product to add it.")).toBeInTheDocument();
  });

  it("typing a count sets it", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: can4L, price: 600, quantity: 4000 });
    renderCart();

    const qty = screen.getByRole("textbox", { name: "Quantity" });
    await user.clear(qty);
    await user.type(qty, "2.5");

    expect(item().quantity).toBe(10000);
  });

  it("the subtotal counts units and services", () => {
    addLine({ id: "a", unit: bottle, price: bottle.price, quantity: 3000 });
    act(() => store().toggleService(makeService({ id: "s1", name: "Oil Change", price: 500 })));
    renderCart();

    expect(screen.getByText("Subtotal · 4 items")).toBeInTheDocument();
  });
});

describe("CartPanel: Start over", () => {
  // aria-hidden drops the accessible name, so find it by its text
  const startOver = () => screen.getByText("Start over").closest("button")!;

  it("is in the DOM but hidden when the cart is empty", () => {
    renderCart();
    expect(startOver()).toHaveAttribute("aria-hidden", "true");
    expect(startOver()).toHaveClass("opacity-0");
    expect(startOver()).toHaveAttribute("tabindex", "-1");
  });

  it("is visible once the cart has something", () => {
    addLine({ id: "a", unit: bottle });
    renderCart();
    expect(startOver()).toHaveAttribute("aria-hidden", "false");
    expect(startOver()).not.toHaveClass("opacity-0");
  });

  it("is visible with only a service in the cart", () => {
    act(() => store().toggleService(makeService({ id: "s1" })));
    renderCart();
    expect(startOver()).toHaveAttribute("aria-hidden", "false");
  });

  it("is not shown when editing an existing sale", () => {
    addLine({ id: "a", unit: bottle });
    render(<CartPanel saleId="S-0001" handlePayment={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /start over/i, hidden: true })).not.toBeInTheDocument();
    expect(screen.getByText("Edit sale")).toBeInTheDocument();
  });

  it("asks first, then clears the sale", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: bottle });
    renderCart();

    await user.click(startOver());
    await user.click(await screen.findByRole("button", { name: "Clear sale" }));

    expect(store().items).toEqual([]);
  });

  it("Keep leaves the cart alone", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: bottle });
    renderCart();

    await user.click(startOver());
    await user.click(await screen.findByRole("button", { name: "Keep" }));

    expect(store().items).toHaveLength(1);
  });
});

describe("CartPanel: sale discount", () => {
  it("typing sets the store discount and the total follows", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: makeUnit({ id: "u", price: 1250 }), price: 1250, quantity: 2000 });
    renderCart();

    const input = screen.getByRole("textbox", { name: "Discount on the whole sale" });
    await user.clear(input);
    await user.type(input, "5");

    expect(store().discount).toBe(500);
    expect(screen.getByText("$20.00")).toBeInTheDocument();
    // subtotal stays before the discount
    expect(screen.getAllByText("$25.00").length).toBeGreaterThan(0);
  });

  it("shows the store's discount", () => {
    act(() => store().setDiscount(1234));
    renderCart();
    expect(screen.getByRole("textbox", { name: "Discount on the whole sale" })).toHaveValue("12.34");
  });

  it("clearing the input sets the discount to 0", async () => {
    const user = userEvent.setup();
    act(() => store().setDiscount(500));
    renderCart();

    await user.clear(screen.getByRole("textbox", { name: "Discount on the whole sale" }));

    expect(store().discount).toBe(0);
  });

  it("a negative total shows with a minus sign", () => {
    addLine({ id: "a", unit: makeUnit({ id: "u", price: 100 }), price: 100, quantity: 1000 });
    act(() => store().setDiscount(300));
    renderCart();
    expect(screen.getByText("−$2.00")).toBeInTheDocument();
  });
});

describe("CartPanel: sell the size or a litre", () => {
  const box = (name: string) => screen.getByRole("textbox", { name });
  const litre = () => screen.getByRole("button", { name: /^1 L/ });

  it("a tapped product opens on its size, with the cursor on the quantity", () => {
    act(() => store().addOneUnit(can4L));
    renderCart();
    expect(screen.getByRole("button", { name: /^4 L can/ })).toHaveAttribute("aria-pressed", "true");
    expect(litre()).toHaveTextContent("$6.00");
    expect(box("Quantity")).toHaveFocus();
  });

  it("1 L, quantity, Enter, price, Enter: typed without leaving the keyboard", async () => {
    const user = userEvent.setup();
    act(() => store().addOneUnit(can4L));
    renderCart();

    await user.click(litre());
    expect(store().items[0].quantity).toBe(1000);
    await user.keyboard("3{Enter}7.5{Enter}");

    expect(store().items[0]).toMatchObject({ quantity: 3000, price: 750 });
    expect(within(line()).getByText("$22.50")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Quantity" })).not.toBeInTheDocument();
  });

  it("products of one piece or one litre have nothing to choose", () => {
    act(() => store().addOneUnit(bottle));
    renderCart();
    expect(screen.queryByRole("group", { name: "Sell by" })).not.toBeInTheDocument();
  });

  it("only one line is open; tapping another opens that one", async () => {
    const user = userEvent.setup();
    act(() => { store().addOneUnit(bottle); store().addOneUnit(can4L); });
    renderCart();
    expect(screen.getAllByRole("textbox", { name: "Quantity" })).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: /^Castrol/ }));
    expect(store().openItem).toBe(store().items[0].id);
    expect(screen.getAllByRole("textbox", { name: "Quantity" })).toHaveLength(1);
  });

  it("an emptied quantity keeps the line", async () => {
    const user = userEvent.setup();
    act(() => store().addOneUnit(can4L));
    renderCart();
    await user.clear(box("Quantity"));
    expect(box("Quantity")).toHaveValue("");
    await user.tab();
    expect(box("Quantity")).toHaveValue("1");
    expect(store().items[0].quantity).toBe(4000);
  });
});

describe("CartPanel: keypad for the discount and km", () => {
  it("the discount gets the panel keypad, and the total stays in view", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: makeUnit({ id: "u", price: 2500 }), price: 2500, quantity: 1000 });
    const { container } = renderCart();
    const input = screen.getByRole("textbox", { name: "Discount on the whole sale" });
    await user.click(input);

    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
    expect(container.querySelector("footer")!.className).not.toContain("pointer-coarse:hidden");

    await user.click(screen.getByRole("button", { name: "5" }));
    expect(store().discount).toBe(500);
    expect(screen.getByText("$20.00")).toBeInTheDocument();
  });

  it("a cart line's amount still makes room by hiding the footer", async () => {
    const user = userEvent.setup();
    addLine({ id: "a", unit: bottle, price: bottle.price, quantity: 1000 });
    act(() => store().setOpenItem("a"));
    const { container } = renderCart();
    await user.click(screen.getByRole("textbox", { name: "Quantity" }));
    expect(container.querySelector("footer")!.className).toContain("pointer-coarse:hidden");
  });
});

describe("CartPanel: walk-in", () => {
  it("shows Walk-in, without an odometer, for the shared walk-in vehicle", () => {
    act(() =>
      store().setVehicleAndCustomer({
        id: "v-walk",
        customer: { id: "c-walk", name: "Walk-in", note: "", address: "", contact: "" },
        plateNumber: "",
        makeAndModel: "-",
        vehicleType: VehicleType.OTHER,
        mileage: 0,
        vinNo: "",
        engineNo: "",
        note: "",
      })
    );
    renderCart();
    expect(screen.getByText("Walk-in")).toBeInTheDocument();
    expect(screen.queryByText("No plate")).not.toBeInTheDocument();
    expect(document.querySelector('[data-amount="km"]')).toBeNull();
  });
});
