import { describe, expect, it } from "vitest";
import { parseRailMindLink, projectHrefFor, railMindUrl } from "./link";
import { findProjectsHoldingEvidence, type KeyValueStorage } from "@/lib/store/pipeline-store";

const EV = "ev_01M1TXDCT00000000000000001";
const EV2 = "ev_01M1TXDCT00000000000000002";

function memory(entries: Record<string, string>): KeyValueStorage {
  const keys = Object.keys(entries);
  return {
    length: keys.length,
    key: (i) => keys[i] ?? null,
    getItem: (k) => entries[k] ?? null,
  };
}

describe("parseRailMindLink", () => {
  it("reads valid parameters from a query string or Next.js searchParams", () => {
    const q = `?focus=${EV}&rm_entity=evo_01&rm_ref=mutabasir:evidence_object:${EV}&rm_lang=ar`;
    const a = parseRailMindLink(q);
    expect(a).toEqual({ focus: EV, entity: "evo_01", ref: `mutabasir:evidence_object:${EV}`, lang: "ar", fromRailMind: true });
    expect(parseRailMindLink({ focus: EV, rm_lang: "en", other: ["x"] })).toMatchObject({ focus: EV, lang: "en", fromRailMind: true });
  });

  it("drops invalid values as if absent", () => {
    const b = parseRailMindLink(`?focus=ev_bad&rm_entity=${encodeURIComponent('x"><script>')}&rm_lang=fr`);
    expect(b).toEqual({ focus: null, entity: null, ref: null, lang: null, fromRailMind: false });
  });

  it("is not a RailMind link on focus alone", () => {
    expect(parseRailMindLink(`?focus=${EV}`).fromRailMind).toBe(false);
  });
});

describe("projectHrefFor", () => {
  it("carries the RailMind parameters to the project page", () => {
    const link = parseRailMindLink(`?rm_entity=evo_01&rm_lang=ar`);
    expect(projectHrefFor("p 1", EV, link)).toBe(`/projects/p%201?focus=${EV}&rm_entity=evo_01&rm_lang=ar`);
  });
});

describe("railMindUrl", () => {
  it("accepts https and loopback http only, without credentials", () => {
    expect(railMindUrl("https://railmind.example.test")).toBe("https://railmind.example.test/");
    expect(railMindUrl("http://localhost:4173")).toBe("http://localhost:4173/");
    expect(railMindUrl("http://railmind.example.test")).toBeNull();
    expect(railMindUrl("javascript:alert(1)")).toBeNull();
    expect(railMindUrl("https://u:p@railmind.example.test")).toBeNull();
    expect(railMindUrl("")).toBeNull();
    expect(railMindUrl(undefined)).toBeNull();
  });
});

describe("findProjectsHoldingEvidence", () => {
  it("finds the project by evidence object or by fact, and skips other keys and corrupt entries", () => {
    const storage = memory({
      "mutabasir.pipeline.v1.p1": JSON.stringify({ evidence: [{ evidence_id: EV }], facts: [] }),
      "mutabasir.pipeline.v1.p2": JSON.stringify({ evidence: [], facts: [{ evidence_id: EV2 }] }),
      "mutabasir.pipeline.v1.p3": "{not json",
      "mutabasir.locale": "ar",
      "other.pipeline.v1.p9": JSON.stringify({ evidence: [{ evidence_id: EV }] }),
    });
    expect(findProjectsHoldingEvidence(EV, storage)).toEqual(["p1"]);
    expect(findProjectsHoldingEvidence(EV2, storage)).toEqual(["p2"]);
    expect(findProjectsHoldingEvidence("ev_01M1TXDCT00000000000000003", storage)).toEqual([]);
  });

  it("reports every project when the id appears more than once, and nothing without storage", () => {
    const storage = memory({
      "mutabasir.pipeline.v1.b": JSON.stringify({ evidence: [{ evidence_id: EV }] }),
      "mutabasir.pipeline.v1.a": JSON.stringify({ facts: [{ evidence_id: EV }] }),
    });
    expect(findProjectsHoldingEvidence(EV, storage)).toEqual(["a", "b"]);
    expect(findProjectsHoldingEvidence(EV, null)).toEqual([]);
  });
});
