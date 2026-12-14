/// <reference types="node" />
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// jsdom can't paginate, so guard the print rules that let a long invoice run onto more pages.
describe("Invoice print stylesheet", () => {
  const css = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");
  const blocks = [...css.matchAll(/\.a4-page\s*\{([^}]*)\}/g)].map((m) => m[1]);

  it("never fixes the page height, so long invoices run onto more pages", () => {
    expect(blocks.length).toBeGreaterThan(0);
    for (const b of blocks) {
      expect(b).not.toMatch(/(^|[;\s])height:\s*297mm/);
      expect(b).not.toMatch(/max-height/);
      expect(b).not.toMatch(/overflow:\s*(hidden|clip)/);
    }
  });

  it("sets A4 page margins on every printed page", () => {
    expect(css).toMatch(/@page\s*\{[^}]*size:\s*A4[^}]*margin:/);
  });
});
