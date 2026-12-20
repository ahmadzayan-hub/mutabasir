import { describe, expect, it } from "vitest";
import { reviewKey } from "@/lib/brief/evidence-gate";
import { currentPublishedSnapshot } from "@/lib/brief/local-publication";
import type { PipelineState } from "@/lib/store/pipeline-store";

const valid = () => {
  const s = {
    documents: [{ id: "doc", project_id: "p" }],
    facts: [{ project_id: "p", document_id: "doc", origin: "llm",
      fact_type: "open_risk", citation_quote: "غرامة تأخير ٠٫٥٪", payload_json: { rate: 0.5 }, user_verified: true }],
    briefs: [{ id: "b", project_id: "p", text_en: "Synthetic", text_ar: "مثال اصطناعي" }],
    snapshots: [{ project_id: "p", published: true, brief_id: "b" }],
  } as unknown as PipelineState;
  s.facts[0]!.review_key = reviewKey(s.facts[0]!);
  s.briefs[0]!.evidence_key = JSON.stringify([s.facts.map(reviewKey), "Synthetic", "مثال اصطناعي"]);
  return s;
};

describe("local publication selection", () => {
  it("accepts the exact current reviewed version", () => {
    expect(currentPublishedSnapshot(valid())?.brief.text_ar).toBe("مثال اصطناعي");
  });
  it("rejects a later draft, even before approval", () => {
    const s = valid();
    s.briefs.unshift({ ...s.briefs[0]!, id: "new" });
    expect(currentPublishedSnapshot(s)).toBeNull();
  });
  it.each(["brief", "claim", "quote", "revocation", "source removal", "old brief without binding"] as const)(
    "refuses publication after %s",
    (kind) => {
      const s = valid();
      switch (kind) {
        case "brief": s.briefs[0]!.text_ar += " تعديل"; break;
        case "claim": s.facts[0]!.payload_json = { rate: 0.05 }; break;
        case "quote": s.facts[0]!.citation_quote = "مرجع مختلف"; break;
        case "revocation": s.facts[0]!.user_verified = false; break;
        case "source removal": s.documents = []; break;
        case "old brief without binding": s.briefs[0]!.evidence_key = undefined; break;
      }
      expect(currentPublishedSnapshot(s)).toBeNull();
    },
  );
});
