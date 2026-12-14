import { describe, expect, it } from "vitest";
import { getLogoSrc } from "./image";

describe("getLogoSrc", () => {
  it("uses the backend-signed url", () => {
    expect(getLogoSrc({ logoUrl: "https://signed/logo" })).toBe("https://signed/logo");
  });

  it("returns undefined without a signed url so the default logo shows", () => {
    expect(getLogoSrc({ logoUrl: null })).toBeUndefined();
    expect(getLogoSrc({})).toBeUndefined();
  });
});
