import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeItem, makeProduct, makeService, makeServiceSelectorItem, makeUnit } from "@/test/fixtures";
import { usePosStore } from "@/features/pos/store/pos";
import { PaymentDetail } from "@/features/order-detail/components/payment-tab";
import { ItemCart, ItemCartService, ItemCartUnit } from "./item-cart";

const oilChange = makeService({ id: "oil-change", name: "Oil Change", price: 500 });

function Cart() {
  const { items, maintenance } = usePosStore();
  return (
    <>
      <ItemCart>
        {items.map((i) => <ItemCartUnit item={i} key={i.id} />)}
        {maintenance.services.map((s) => <ItemCartService maintenanceService={s} key={s.service.id} />)}
      </ItemCart>
      <PaymentDetail>{null}</PaymentDetail>
    </>
  );
}

const row = (label: string) => screen.getByText(label).parentElement as HTMLElement;

beforeEach(() => {
  const store = usePosStore.getState();
  store.resetPos();
  store.setServiceSelectorItems([makeServiceSelectorItem(oilChange)]);
  store.addItem(makeItem({
    id: "bottle",
    price: 1250,
    discount: 50,
    quantity: 2000,
    unit: makeUnit({ name: "Bottle", product: makeProduct({ name: "Engine Oil 10W-40", identifier: "EO-1040" }) }),
  }));
  store.addService("oil-change");
  store.setDiscount(400);
});

describe("cart with unit items and services", () => {
  it("renders each line with its total and the payment summary", () => {
    render(<Cart />);

    expect(screen.getByText("Engine Oil 10W-40")).toBeInTheDocument();
    expect(screen.getByText("(EO-1040)")).toBeInTheDocument();
    expect(screen.getByText("Bottle")).toBeInTheDocument();
    expect(screen.getByText("Oil Change")).toBeInTheDocument();

    expect(screen.getByText("$ 24.00")).toBeInTheDocument();
    expect(screen.getByText("$ 5.00")).toBeInTheDocument();

    expect(within(row("Sub Total")).getByText("$ 29.00")).toBeInTheDocument();
    expect(within(row("Total")).getByText("$ 25.00")).toBeInTheDocument();
  });

  it("removes a service from the sale and the totals", async () => {
    const user = userEvent.setup();
    render(<Cart />);

    const serviceCard = screen.getByText("Oil Change").closest(".relative.border") as HTMLElement;
    await user.click(within(serviceCard).getAllByRole("button")[0]);

    expect(screen.queryByText("Oil Change")).not.toBeInTheDocument();
    expect(usePosStore.getState().maintenance.services).toHaveLength(0);
    expect(within(row("Sub Total")).getByText("$ 24.00")).toBeInTheDocument();
  });

  it("removes a unit item", async () => {
    const user = userEvent.setup();
    render(<Cart />);

    const itemCard = screen.getByText("Engine Oil 10W-40").closest(".relative.border") as HTMLElement;
    await user.click(within(itemCard).getAllByRole("button")[0]);

    expect(usePosStore.getState().items).toHaveLength(0);
    expect(within(row("Sub Total")).getByText("$ 5.00")).toBeInTheDocument();
  });

  it("increments the quantity of a unit item", async () => {
    const user = userEvent.setup();
    render(<Cart />);

    const itemCard = screen.getByText("Engine Oil 10W-40").closest(".relative.border") as HTMLElement;
    const buttons = within(itemCard).getAllByRole("button");
    await user.click(buttons[buttons.length - 1]);

    expect(usePosStore.getState().items[0].quantity).toBe(3000);
    expect(within(row("Sub Total")).getByText("$ 41.00")).toBeInTheDocument();
  });
});
