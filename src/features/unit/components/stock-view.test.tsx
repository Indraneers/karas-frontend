import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeProduct, makeUnit } from "@/test/fixtures";
import { useLang } from "@/lib/i18n";
import { ItemCell, PackPriceCell, StockCell, StockSummary } from "./stock-view";

beforeEach(() => useLang.setState({ lang: "en" }));

const bottles = (n: number, extra = {}) => makeUnit({ quantity: n * 1000, toBaseUnit: 1000, ...extra });

describe("StockSummary", () => {
  const units = [bottles(10, { price: 500 }), bottles(2, { price: 1000 }), bottles(0), bottles(-1)];

  it("shows items, low, out and stock value", () => {
    render(<StockSummary units={units} filter={undefined} onFilter={() => {}} />);
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Running low/ })).toHaveTextContent("1");
    expect(screen.getByRole("button", { name: /Out of stock/ })).toHaveTextContent("2");
    expect(screen.getByText("$70.00")).toBeInTheDocument();
  });

  it("tapping low filters, tapping it again clears", async () => {
    const onFilter = vi.fn();
    const { rerender } = render(<StockSummary units={units} filter={undefined} onFilter={onFilter} />);
    await userEvent.click(screen.getByRole("button", { name: /Running low/ }));
    expect(onFilter).toHaveBeenLastCalledWith("low");

    rerender(<StockSummary units={units} filter="low" onFilter={onFilter} />);
    expect(screen.getByRole("button", { name: /Running low/ })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: /Running low/ }));
    expect(onFilter).toHaveBeenLastCalledWith(undefined);
  });

  it("switches straight from low to out", async () => {
    const onFilter = vi.fn();
    render(<StockSummary units={units} filter="low" onFilter={onFilter} />);
    await userEvent.click(screen.getByRole("button", { name: /Out of stock/ }));
    expect(onFilter).toHaveBeenLastCalledWith("out");
  });

  it("shows placeholders while loading, not zeros", () => {
    render(<StockSummary units={undefined} filter={undefined} onFilter={() => {}} />);
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it("reads in Khmer", () => {
    useLang.setState({ lang: "km" });
    render(<StockSummary units={units} filter={undefined} onFilter={() => {}} />);
    expect(screen.getByText("ជិតអស់")).toBeInTheDocument();
    expect(screen.getByText("អស់ស្តុក")).toBeInTheDocument();
  });
});

describe("StockCell", () => {
  it.each([
    [12, "In stock"],
    [2, "Low"],
    [0, "Out"],
    [-2, "Out"],
  ])("%d packs shows %s", (n, tag) => {
    render(<StockCell unit={bottles(n)} />);
    expect(screen.getByText(String(n))).toBeInTheDocument();
    expect(screen.getByText(tag)).toBeInTheDocument();
  });
});

describe("PackPriceCell", () => {
  it("shows the pack price and the per-litre price for oil", () => {
    render(<PackPriceCell unit={makeUnit({ price: 1241, toBaseUnit: 4000, product: makeProduct({ variable: true, baseUnit: "L" }) })} />);
    expect(screen.getByText("$49.64")).toBeInTheDocument();
    expect(screen.getByText(/\$12\.41 \/ L/)).toBeInTheDocument();
  });

  it("shows one price for things sold by count", () => {
    render(<PackPriceCell unit={makeUnit({ price: 2099, product: makeProduct({ variable: false }) })} />);
    expect(screen.getByText("$20.99")).toBeInTheDocument();
    expect(screen.queryByText(/\//)).not.toBeInTheDocument();
  });
});

describe("ItemCell", () => {
  it("shows product, pack name and code", () => {
    render(<ItemCell unit={makeUnit({ name: "Drum", product: makeProduct({ name: "Grantt 5W-30", identifier: "SP" }) })} />);
    expect(screen.getByText("Grantt 5W-30")).toBeInTheDocument();
    expect(screen.getByText("Drum")).toBeInTheDocument();
    expect(screen.getByText("SP")).toBeInTheDocument();
  });

  it("leaves out the code tag when there is none", () => {
    const { container } = render(<ItemCell unit={makeUnit({ product: makeProduct({ identifier: "" }) })} />);
    expect(container.querySelectorAll(".rounded-\\[5px\\]")).toHaveLength(0);
  });
});
