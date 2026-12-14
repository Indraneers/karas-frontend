import { describe, expect, it } from "vitest";
import { convertDateToLocaleDate } from "./date";

describe("convertDateToLocaleDate", () => {
  it("formats a date as local wall-clock time without a zone", () => {
    expect(convertDateToLocaleDate(new Date(2026, 0, 5, 9, 7, 3))).toBe("2026-01-05T09:07:03");
  });

  it("pads single digits and uses 24h time", () => {
    expect(convertDateToLocaleDate(new Date(2026, 11, 31, 23, 59, 59))).toBe("2026-12-31T23:59:59");
  });
});
