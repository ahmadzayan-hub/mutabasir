// Where to send someone after sign-in. `next` is user-supplied (it rides in
// the sign-in URL), so it is accepted only as a path on this site. A value
// such as "//host" or "/\host" starts with "/" but browsers read it as
// another site; those, absolute URLs and anything unparsable fall back to
// /projects. Path, query and hash are kept so a deep link survives sign-in.

export const DEFAULT_AFTER_SIGN_IN = "/projects";

const AUTH_PAGES = ["/sign-in", "/sign-up"];
const BASE = "http://mutabasir.invalid";

export function safeNextPath(raw: string | null | undefined): string {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 2048) {
    return DEFAULT_AFTER_SIGN_IN;
  }
  // Must start with exactly one "/" followed by something other than "/" or "\".
  if (!/^\/(?![/\\])/.test(raw)) return DEFAULT_AFTER_SIGN_IN;
  // Control characters (tabs, newlines) are stripped by URL parsers and can
  // turn "/\t/host" into "//host"; refuse them outright.
  if (/[\u0000-\u001f\u007f]/.test(raw)) return DEFAULT_AFTER_SIGN_IN;
  let url: URL;
  try {
    url = new URL(raw, BASE);
  } catch {
    return DEFAULT_AFTER_SIGN_IN;
  }
  if (url.origin !== BASE) return DEFAULT_AFTER_SIGN_IN;
  if (AUTH_PAGES.some((p) => url.pathname === p || url.pathname.startsWith(p + "/"))) {
    return DEFAULT_AFTER_SIGN_IN;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}
