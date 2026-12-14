import { describe, expect, it } from "vitest";
import {
  convertCurrencyStringToRawCurrency,
  convertRawCurrencyToCurrencyString,
  convertRawCurrencyToDisplayCurrency,
  formatMoney,
} from "./currency";

describe("currency conversion (amounts are stored in cents)", () => {
  it("converts cents to an editable dollar string", () => {
    expect(convertRawCurrencyToCurrencyString(1250)).toBe("12.5");
    expect(convertRawCurrencyToCurrencyString(0)).toBe("0");
    expect(convertRawCurrencyToCurrencyString(5)).toBe("0.05");
  });

  it("formats cents for display with two decimals", () => {
    expect(convertRawCurrencyToDisplayCurrency(1250)).toBe("12.50");
    expect(convertRawCurrencyToDisplayCurrency(5)).toBe("0.05");
    expect(convertRawCurrencyToDisplayCurrency(-300)).toBe("-3.00");
    expect(convertRawCurrencyToDisplayCurrency(214850)).toBe("2,148.50");
  });

  it("returns an empty string for a missing amount", () => {
    expect(convertRawCurrencyToCurrencyString(undefined as unknown as number)).toBe("");
    expect(convertRawCurrencyToDisplayCurrency(undefined as unknown as number)).toBe("");
  });

  it("parses dollar strings to whole cents without float drift", () => {
    expect(convertCurrencyStringToRawCurrency("12")).toBe(1200);
    expect(convertCurrencyStringToRawCurrency("19.99")).toBe(1999);
    expect(convertCurrencyStringToRawCurrency("1.15")).toBe(115);
    expect(convertCurrencyStringToRawCurrency("0.1")).toBe(10);
    expect(convertCurrencyStringToRawCurrency("")).toBe(0);
  });

  it("round-trips cents through the editable string", () => {
    for (const cents of [0, 1, 99, 1050, 123456]) {
      expect(convertCurrencyStringToRawCurrency(convertRawCurrencyToCurrencyString(cents))).toBe(cents);
    }
  });
});

describe("formatMoney", () => {
  it("formats zero", () => {
    expect(formatMoney(0)).toBe("$0.00");
    expect(formatMoney(-0)).toBe("$0.00");
  });

  it("groups thousands and keeps two decimals", () => {
    expect(formatMoney(5)).toBe("$0.05");
    expect(formatMoney(1250)).toBe("$12.50");
    expect(formatMoney(214850)).toBe("$2,148.50");
    expect(formatMoney(100000000)).toBe("$1,000,000.00");
  });

  it("puts a real minus sign before the dollar sign for negatives", () => {
    expect(formatMoney(-300)).toBe("\u2212$3.00");
    expect(formatMoney(-214850)).toBe("\u2212$2,148.50");
    expect(formatMoney(-1)).toBe("\u2212$0.01");
  });

  it("rounds fractional cents to whole cents first", () => {
    expect(formatMoney(637.5)).toBe("$6.38");
    expect(formatMoney(333.3333)).toBe("$3.33");
    expect(formatMoney(-0.4)).toBe("$0.00");
  });
});
