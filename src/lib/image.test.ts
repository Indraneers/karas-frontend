import { describe, expect, it, vi } from "vitest";
import { getImageUrl, getLogoSrc } from "./image";

describe("getImageUrl", () => {
  it("joins the MinIO url, bucket and object path", () => {
    vi.stubEnv("VITE_MINIO_URL", "https://minio.example.com");
    vi.stubEnv("VITE_BUCKET_NAME", "karas");

    expect(getImageUrl("/units/oil.webp")).toBe("https://minio.example.com/karas/units/oil.webp");
  });

  it("expects object paths to start with a slash", () => {
    vi.stubEnv("VITE_MINIO_URL", "https://minio.example.com");
    vi.stubEnv("VITE_BUCKET_NAME", "karas");

    expect(getImageUrl("units/oil.webp")).toBe("https://minio.example.com/karasunits/oil.webp");
  });
});

describe("getLogoSrc", () => {
  it("prefers the backend-signed url", () => {
    expect(getLogoSrc({ logo: "/karas/logo.png", logoUrl: "https://signed/logo" })).toBe("https://signed/logo");
  });

  it("falls back to the public path when no signed url", () => {
    vi.stubEnv("VITE_MINIO_URL", "https://minio.example.com");
    vi.stubEnv("VITE_BUCKET_NAME", "karas");
    expect(getLogoSrc({ logo: "/karas/logo.png", logoUrl: null })).toBe("https://minio.example.com/karas/karas/logo.png");
  });

  it("returns undefined without a logo so the default is shown", () => {
    expect(getLogoSrc({ logo: "" })).toBeUndefined();
  });
});
