import { describe, expect, it } from "vitest";
import { DEFAULT_AFTER_SIGN_IN, safeNextPath } from "./safe-next";

describe("safeNextPath", () => {
  it("keeps a path on this site with its query and hash", () => {
    expect(safeNextPath("/projects/p1?focus=ev_1&rm_lang=ar#facts")).toBe(
      "/projects/p1?focus=ev_1&rm_lang=ar#facts",
    );
    expect(safeNextPath("/evidence/ev_01M1TXDCT00000000000000001")).toBe(
      "/evidence/ev_01M1TXDCT00000000000000001",
    );
  });

  it("refuses addresses that leave the site", () => {
    for (const bad of [
      "//attacker.example",
      "//attacker.example/projects",
      "/\\attacker.example",
      "\\\\attacker.example",
      "https://attacker.example",
      "javascript:alert(1)",
      "/\t/attacker.example",
      "/\n/attacker.example",
      "attacker.example",
    ]) {
      expect(safeNextPath(bad), bad).toBe(DEFAULT_AFTER_SIGN_IN);
    }
  });

  it("falls back when empty, missing, too long or an auth page", () => {
    expect(safeNextPath(undefined)).toBe(DEFAULT_AFTER_SIGN_IN);
    expect(safeNextPath(null)).toBe(DEFAULT_AFTER_SIGN_IN);
    expect(safeNextPath("")).toBe(DEFAULT_AFTER_SIGN_IN);
    expect(safeNextPath("/" + "a".repeat(2048))).toBe(DEFAULT_AFTER_SIGN_IN);
    expect(safeNextPath("/sign-in?next=/projects")).toBe(DEFAULT_AFTER_SIGN_IN);
    expect(safeNextPath("/sign-up")).toBe(DEFAULT_AFTER_SIGN_IN);
  });

  it("normalises dot segments without leaving the site", () => {
    expect(safeNextPath("/projects/../settings")).toBe("/settings");
    expect(safeNextPath("/../../etc")).toBe("/etc");
  });
});
