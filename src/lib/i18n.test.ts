import { beforeEach, describe, expect, it } from "vitest";
import { kmText, trIn, trNow, useLang } from "./i18n";

const files = import.meta.glob<Record<string, string>>("./i18n-km/*.ts", { eager: true, import: "default" });

beforeEach(() => useLang.setState({ lang: "en" }));

describe("trIn", () => {
  it("returns English as is", () => {
    expect(trIn("en", "Save")).toBe("Save");
  });

  it("translates to Khmer and falls back to English when missing", () => {
    expect(trIn("km", "Save")).toBe(kmText["Save"]);
    expect(trIn("km", "Something nobody translated")).toBe("Something nobody translated");
  });

  it("fills {placeholders} in both languages and leaves unknown ones", () => {
    expect(trIn("en", "{n} total", { n: 5 })).toBe("5 total");
    expect(trIn("km", "{n} total", { n: 5 })).toContain("5");
    expect(trIn("en", "{a} and {b}", { a: 1 })).toBe("1 and {b}");
  });

  it("trNow follows the language picked", () => {
    useLang.setState({ lang: "km" });
    expect(trNow("Save")).toBe(kmText["Save"]);
  });
});

describe("Khmer word files", () => {
  it("never give the same English two different translations (last file would win silently)", () => {
    const seen: Record<string, { file: string; km: string }> = {};
    const clashes: string[] = [];
    for (const [file, words] of Object.entries(files)) {
      for (const [en, km] of Object.entries(words)) {
        const prev = seen[en];
        if (prev && prev.km !== km) clashes.push(`"${en}": ${prev.file}=${prev.km} vs ${file}=${km}`);
        seen[en] = { file, km };
      }
    }
    expect(clashes).toEqual([]);
  });

  it("have no empty translations", () => {
    expect(Object.entries(kmText).filter(([, km]) => !km.trim()).map(([en]) => en)).toEqual([]);
  });

  it("keep every {placeholder} of the English", () => {
    const missing = Object.entries(kmText).flatMap(([en, km]) =>
      (en.match(/\{\w+\}/g) ?? []).filter((p) => !km.includes(p)).map((p) => `${en} → ${p}`)
    );
    expect(missing).toEqual([]);
  });

  it("use the shop's chosen words", () => {
    expect(kmText["New sale"]).toBe("វិក្កយបត្រថ្មី");
    expect(kmText["Filter"]).toBe("ទម្រង់");
    expect(kmText["Add customer"]).toBe("ជ្រើសរើសអតិថិជន");
    expect(kmText["Walk-in"]).toBe("អតិថិជន Walk-in");
  });
});
