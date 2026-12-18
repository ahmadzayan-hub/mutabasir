"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { useLocale } from "@/lib/i18n/locale-provider";
import { RailMindLanguage } from "@/components/railmind/railmind-language";
import { isEvidenceId, projectHrefFor, type RailMindLink } from "@/lib/railmind/link";
import { findProjectsHoldingEvidence } from "@/lib/store/pipeline-store";

type Outcome =
  | { kind: "resolving" }
  | { kind: "invalid" }
  | { kind: "missing" }
  | { kind: "ambiguous"; projects: string[] };

export function EvidenceResolver({ evidenceId, link }: { evidenceId: string; link: RailMindLink }) {
  const { t, dir } = useLocale();
  const router = useRouter();
  const valid = isEvidenceId(evidenceId);
  const [outcome, setOutcome] = useState<Outcome>(valid ? { kind: "resolving" } : { kind: "invalid" });

  useEffect(() => {
    if (!valid) return;
    const projects = findProjectsHoldingEvidence(evidenceId);
    if (projects.length === 1 && projects[0]) {
      // replace: Back returns to the page before the link, not to this resolver.
      router.replace(projectHrefFor(projects[0], evidenceId, link) as Route);
      return;
    }
    setOutcome(projects.length === 0 ? { kind: "missing" } : { kind: "ambiguous", projects });
  }, [valid, evidenceId, link, router]);

  const title =
    outcome.kind === "invalid" ? t.railmind.invalidTitle
    : outcome.kind === "missing" ? t.railmind.notFoundTitle
    : outcome.kind === "ambiguous" ? t.railmind.ambiguousTitle
    : t.railmind.resolving;
  const body =
    outcome.kind === "invalid" ? t.railmind.invalidBody
    : outcome.kind === "missing" ? t.railmind.notFoundBody
    : outcome.kind === "ambiguous" ? t.railmind.ambiguousBody
    : null;

  return (
    <div className="mx-auto max-w-2xl space-y-4" dir={dir}>
      <RailMindLanguage lang={link.lang} />
      <section
        role={outcome.kind === "resolving" ? "status" : "alert"}
        aria-busy={outcome.kind === "resolving"}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
        {body && <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>}
        <dl className="mt-4 space-y-1 text-xs text-slate-500">
          <div className="flex flex-wrap gap-1.5">
            <dt>{t.railmind.evidenceId}</dt>
            <dd className="break-all font-mono" dir="ltr">{evidenceId}</dd>
          </div>
          {link.entity && (
            <div className="flex flex-wrap gap-1.5">
              <dt>{t.railmind.platformId}</dt>
              <dd className="break-all font-mono" dir="ltr">{link.entity}</dd>
            </div>
          )}
        </dl>
        {outcome.kind === "ambiguous" && (
          <ul className="mt-4 space-y-2">
            {outcome.projects.map((p) => (
              <li key={p}>
                <Link
                  href={projectHrefFor(p, evidenceId, link) as Route}
                  className="font-mono text-sm text-brand-navy underline underline-offset-2"
                  dir="ltr"
                >
                  {p}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {outcome.kind !== "resolving" && (
          <Link
            href="/projects"
            className="mt-5 inline-flex h-9 items-center rounded-md bg-brand-navy px-3 text-sm font-medium text-white"
          >
            {t.railmind.openProjects}
          </Link>
        )}
      </section>
    </div>
  );
}
