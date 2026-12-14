import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ItemCounter } from "./item-counter";

function buttons() {
  const [minus, plus] = screen.getAllByRole("button");
  return { minus, plus };
}

describe("ItemCounter", () => {
  it("shows discrete quantities as unit counts and steps by one unit", async () => {
    const user = userEvent.setup();
    const setValue = vi.fn();
    render(<ItemCounter value={24000} toBaseUnit={12000} setValue={setValue} />);

    expect(screen.getByRole("textbox")).toHaveValue("2");
    expect(screen.getByText("Qty")).toBeInTheDocument();

    await user.click(buttons().plus);
    expect(setValue).toHaveBeenLastCalledWith(36000);

    await user.click(buttons().minus);
    expect(setValue).toHaveBeenLastCalledWith(12000);
  });

  it("decrements a single discrete unit to zero", async () => {
    const user = userEvent.setup();
    const setValue = vi.fn();
    render(<ItemCounter value={1000} toBaseUnit={1000} setValue={setValue} />);

    await user.click(buttons().minus);

    expect(setValue).toHaveBeenLastCalledWith(0);
  });

  it("shows variable quantities in the base unit and steps by one", async () => {
    const user = userEvent.setup();
    const setValue = vi.fn();
    render(<ItemCounter variable baseUnit="L" value={2500} toBaseUnit={1000} setValue={setValue} />);

    expect(screen.getByRole("textbox")).toHaveValue("2.5");
    expect(screen.getByText("L")).toBeInTheDocument();

    await user.click(buttons().plus);
    expect(setValue).toHaveBeenLastCalledWith(3500);
  });

  it("accepts typed quantities up to three decimals", async () => {
    const user = userEvent.setup();
    const setValue = vi.fn();
    render(<ItemCounter variable baseUnit="L" value={0} toBaseUnit={1000} setValue={setValue} />);

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "1.25");

    expect(setValue).toHaveBeenLastCalledWith(1250);
  });
});
