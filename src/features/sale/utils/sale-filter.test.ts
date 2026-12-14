import { describe, expect, it } from "vitest";
import { PaymentType, StatusEnum } from "../types/sale";
import { parseSaleFilterSearch } from "./sale-filter";

describe("parseSaleFilterSearch", () => {
  it("defaults to the first page with no filters", () => {
    expect(parseSaleFilterSearch({})).toEqual({
      createdAtFrom: undefined,
      createdAtTo: undefined,
      customerId: undefined,
      vehicleId: undefined,
      userId: undefined,
      paymentType: undefined,
      status: undefined,
      page: 0,
    });
  });

  it("parses ISO date strings from the URL into Dates", () => {
    const filter = parseSaleFilterSearch({
      createdAtFrom: "2026-01-01T00:00:00.000Z",
      createdAtTo: "2026-01-31T23:59:59.000Z",
    });
    expect(filter.createdAtFrom?.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    expect(filter.createdAtTo?.toISOString()).toBe("2026-01-31T23:59:59.000Z");
  });

  it("drops dates that do not parse", () => {
    const filter = parseSaleFilterSearch({ createdAtFrom: "not-a-date", createdAtTo: "" });
    expect(filter.createdAtFrom).toBeUndefined();
    expect(filter.createdAtTo).toBeUndefined();
  });

  it("keeps ids, payment type, status and page", () => {
    expect(
      parseSaleFilterSearch({
        customerId: "c-1",
        vehicleId: "v-1",
        userId: "u-1",
        paymentType: PaymentType.BANK,
        status: StatusEnum.PAID,
        page: 3,
      }),
    ).toMatchObject({
      customerId: "c-1",
      vehicleId: "v-1",
      userId: "u-1",
      paymentType: PaymentType.BANK,
      status: StatusEnum.PAID,
      page: 3,
    });
  });

  it("treats empty strings as no filter", () => {
    const filter = parseSaleFilterSearch({ customerId: "", paymentType: "", status: "" });
    expect(filter.customerId).toBeUndefined();
    expect(filter.paymentType).toBeUndefined();
    expect(filter.status).toBeUndefined();
  });

  it("does not pass unknown params through", () => {
    expect(parseSaleFilterSearch({ foo: "bar" })).not.toHaveProperty("foo");
  });
});
