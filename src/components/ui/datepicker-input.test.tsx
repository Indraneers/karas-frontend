import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DatePickerInput } from "./datepicker-input";

describe("DatePickerInput", () => {
  it("shows a placeholder without a value", () => {
    render(<DatePickerInput />);
    expect(screen.getByRole("button", { name: /select date/i })).toBeInTheDocument();
  });

  it("formats the selected value", () => {
    render(<DatePickerInput value={new Date(2026, 0, 15)} />);
    expect(screen.getByRole("button", { name: /jan 15, 2026/i })).toBeInTheDocument();
  });

  it("opens a calendar and reports the picked day", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePickerInput onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: /select date/i }));
    expect(await screen.findByRole("grid")).toBeInTheDocument();

    // The calendar opens on the current month.
    const today = new Date();
    const target = new Date(today.getFullYear(), today.getMonth(), 20);
    const day20 = screen.getAllByRole("button").find((b) => b.getAttribute("data-day") === target.toLocaleDateString());
    expect(day20).toBeDefined();
    await user.click(day20!);

    expect(onChange).toHaveBeenCalledTimes(1);
    const picked = onChange.mock.calls[0][0] as Date;
    expect([picked.getFullYear(), picked.getMonth(), picked.getDate()]).toEqual([target.getFullYear(), target.getMonth(), 20]);
  });
});
