import { describe, expect, it } from "vitest";
import { isValidVariableQty } from "./variable";

describe("isValidVariableQty", () => {
  it.each(["", "1", "12", "1.5", "1.234", ".", "-2", "0."])("accepts %j", (value) => {
    expect(isValidVariableQty(value)).toBe(true);
  });

  it.each(["1.2345", "abc", "1,5", "1.2.3", "--1", " 1"])("rejects %j", (value) => {
    expect(isValidVariableQty(value)).toBe(false);
  });
});
