import { notFound } from "next/navigation";
import { getProject } from "@/lib/store/projects";
import { parseRailMindLink } from "@/lib/railmind/link";
import { ProjectDetailView } from "./project-detail-view";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();
  // A RailMind link (?focus=<evidence id>&rm_...) highlights one fact; it changes nothing.
  const link = parseRailMindLink(await searchParams);
  return <ProjectDetailView project={project} link={link} />;
}
