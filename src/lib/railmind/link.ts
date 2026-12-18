// Links from RailMind Agent OS (the platform shell). A link opens a page and
// highlights a record; it never changes data and never bypasses sign-in or
// access rules. See docs/railmind-links.md.

import { EVIDENCE_ID_RE } from "@/lib/evidence/evidence";

export type RailMindLang = "ar" | "en";

export interface RailMindLink {
  /** Evidence id to highlight (`focus`), valid against the contract pattern. */
  focus: string | null;
  /** Platform entity id, shown to the reader and never used for a lookup. */
  entity: string | null;
  /** Platform reference (`sourceSystem:entityType:entityId`), shown only. */
  ref: string | null;
  lang: RailMindLang | null;
  /** True when any RailMind parameter is present and valid. */
  fromRailMind: boolean;
}

export const NO_RAILMIND_LINK: RailMindLink = {
  focus: null,
  entity: null,
  ref: null,
  lang: null,
  fromRailMind: false,
};

const SAFE_ID = /^[A-Za-z0-9._:-]{1,128}$/;

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

function read(params: ParamSource, key: string): string | null {
  if (params instanceof URLSearchParams) return params.get(key);
  const v = params[key];
  return typeof v === "string" ? v : null;
}

export function isEvidenceId(value: string | null | undefined): value is string {
  return typeof value === "string" && EVIDENCE_ID_RE.test(value);
}

/** Read a RailMind link from a query string or Next.js `searchParams`. Invalid values are dropped. */
export function parseRailMindLink(params: ParamSource | string): RailMindLink {
  const source = typeof params === "string" ? new URLSearchParams(params) : params;
  const focus = read(source, "focus");
  const entity = read(source, "rm_entity");
  const ref = read(source, "rm_ref");
  const rawLang = read(source, "rm_lang");
  const link: RailMindLink = {
    focus: isEvidenceId(focus) ? focus : null,
    entity: entity && SAFE_ID.test(entity) ? entity : null,
    ref: ref && SAFE_ID.test(ref) ? ref : null,
    lang: rawLang === "ar" || rawLang === "en" ? rawLang : null,
    fromRailMind: false,
  };
  link.fromRailMind = Boolean(link.entity || link.ref || link.lang);
  return link;
}

/** The project page that holds the evidence, carrying the RailMind parameters on. */
export function projectHrefFor(projectId: string, evidenceId: string, link: RailMindLink): string {
  const q = new URLSearchParams();
  q.set("focus", evidenceId);
  if (link.entity) q.set("rm_entity", link.entity);
  if (link.ref) q.set("rm_ref", link.ref);
  if (link.lang) q.set("rm_lang", link.lang);
  return `/projects/${encodeURIComponent(projectId)}?${q.toString()}`;
}

/**
 * The RailMind host for the "Back to RailMind" link: https, or http on a
 * loopback host, with no credentials. Anything else means no link.
 */
export function railMindUrl(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) return null;
  return url.toString();
}
