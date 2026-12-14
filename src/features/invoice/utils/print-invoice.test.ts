import { afterEach, describe, expect, it, vi } from "vitest";
import { printInvoice } from "./print-invoice";

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("printInvoice", () => {
  it("loads the invoice in a hidden frame that prints itself", () => {
    printInvoice("GR-1040");
    const frame = document.querySelector("iframe")!;
    expect(frame.getAttribute("src")).toBe("/invoice/GR-1040?print=true");
    expect(frame).toHaveAttribute("aria-hidden", "true");
    expect(frame.style.visibility).toBe("hidden");
  });

  it("escapes odd ids", () => {
    printInvoice("a/b c");
    expect(document.querySelector("iframe")!.getAttribute("src")).toBe("/invoice/a%2Fb%20c?print=true");
  });

  it("removes the frame later, not while the print dialog may be open", () => {
    vi.useFakeTimers();
    printInvoice("GR-1");
    vi.advanceTimersByTime(60_000);
    expect(document.querySelector("iframe")).not.toBeNull();
    vi.advanceTimersByTime(60_000);
    expect(document.querySelector("iframe")).toBeNull();
  });
});
