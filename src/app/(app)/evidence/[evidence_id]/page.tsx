import { parseRailMindLink } from "@/lib/railmind/link";
import { EvidenceResolver } from "./evidence-resolver";

export const dynamic = "force-dynamic";

// Resolver for links by evidence id (RailMind Agent OS and any other
// consumer of the EvidenceObject contract). Read only: it finds the project
// that holds the evidence and opens it with the evidence highlighted.
export default async function EvidencePage({
  params,
  searchParams,
}: {
  params: Promise<{ evidence_id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { evidence_id } = await params;
  const link = parseRailMindLink(await searchParams);
  return <EvidenceResolver evidenceId={decodeURIComponent(evidence_id)} link={link} />;
}
