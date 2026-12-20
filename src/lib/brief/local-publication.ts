import { reviewKey } from "@/lib/brief/evidence-gate";
import type { PipelineState } from "@/lib/store/pipeline-store";

/** Local demo only: checks consistency, not source truth or durable authorization. */
export function currentPublishedSnapshot(state: PipelineState | null) {
  const snapshot = state?.snapshots[0];
  const brief = state?.briefs[0];
  if (!state || !snapshot?.published || !brief || brief.id !== snapshot.brief_id
    || brief.project_id !== snapshot.project_id || state.facts.length === 0) return null;

  const docs = new Set(state.documents.filter(d => d.project_id === snapshot.project_id).map(d => d.id));
  if (!state.facts.every(f => f.project_id === snapshot.project_id && f.origin === "llm"
    && !!f.citation_quote?.trim() && docs.has(f.document_id) && f.user_verified
    && f.review_key === reviewKey(f))) return null;

  const key = JSON.stringify([state.facts.map(reviewKey), brief.text_en, brief.text_ar]);
  if (brief.evidence_key !== key) return null;
  return { snapshot, brief, facts: state.facts, documentCount: docs.size };
}
