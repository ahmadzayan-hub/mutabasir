import { describe, expect, it } from "vitest";
import { isProtectedPath, nextParamFor } from "@/proxy";
import { safeNextPath } from "./safe-next";

describe("proxy sign-in redirect", () => {
  it("protects the workspace routes and nothing that merely shares a prefix", () => {
    expect(isProtectedPath("/projects")).toBe(true);
    expect(isProtectedPath("/projects/p1")).toBe(true);
    expect(isProtectedPath("/settings")).toBe(true);
    expect(isProtectedPath("/evidence/ev_01M1TXDCT00000000000000001")).toBe(true);
    expect(isProtectedPath("/projectsx")).toBe(false);
    expect(isProtectedPath("/pricing")).toBe(false);
  });

  it("keeps the query of the requested page through sign-in", () => {
    const next = nextParamFor("/projects/p1", "?focus=ev_1&rm_lang=ar");
    expect(next).toBe("/projects/p1?focus=ev_1&rm_lang=ar");
    expect(safeNextPath(next)).toBe(next);
  });
});
