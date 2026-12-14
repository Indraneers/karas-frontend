import { describe, expect, it, vi } from "vitest";
import { getImageUrl } from "./image";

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
